import React, { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Users, Bed, Wifi, Car, Coffee, Star } from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../Utils/api";
import { rooms as defaultFallbackRooms } from "./RoomsData";
import { useTranslation } from "react-i18next";
import { useCMS } from "../../Context/CMSContext";
import { useExchangeRate } from "../../Hooks/useExchangeRate";
import { trackBookingClick } from "../Analytics/pixelEvents";

const BookingModal = ({ isOpen, onClose, selectedLanguage = "EN" }) => {
  const { t } = useTranslation();
  const { rooms: cmsRooms, sitePhotos } = useCMS();
  const { formatNpr } = useExchangeRate();
  const fallbackRooms = cmsRooms && cmsRooms.length > 0 ? cmsRooms : defaultFallbackRooms;
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  // Fetch rooms when modal opens
  useEffect(() => {
    if (isOpen) {
      fetchRooms();
    }
  }, [isOpen]);

  const fetchRooms = async () => {
    setLoading(true);
    setError(null);
    try {
      // Strictly show the 3 room categories:
      // 1. Budget Family Room
      // 2. Deluxe Room
      // 3. Family Room
      const categories = fallbackRooms.map((r) => {
        let rawImg = Array.isArray(r.image) ? r.image[0] : r.image;
        if (!rawImg || rawImg.trim() === "") {
          const idStr = String(r.id || r.slug || "").toLowerCase();
          if ((idStr.includes("budget") || idStr === "203" || idStr === "303" || idStr === "101") && (sitePhotos?.bookNow_budget || sitePhotos?.roomCard_budget)) {
            rawImg = sitePhotos.bookNow_budget || sitePhotos.roomCard_budget;
          } else if ((idStr.includes("deluxe") || idStr === "201" || idStr === "301") && (sitePhotos?.bookNow_deluxe || sitePhotos?.roomCard_deluxe)) {
            rawImg = sitePhotos.bookNow_deluxe || sitePhotos.roomCard_deluxe;
          } else if ((idStr.includes("family") || idStr === "202" || idStr === "302") && (sitePhotos?.bookNow_family || sitePhotos?.roomCard_family)) {
            rawImg = sitePhotos.bookNow_family || sitePhotos.roomCard_family;
          }
        }

        const cleanedImg = typeof rawImg === "string" ? rawImg.replace(/\.jpeg$/i, ".webp") : rawImg;
        return {
          ...r,
          id: r.id,
          name: r.name, // Clean category name (no Room 101/201 etc.)
          Noroom: 2,
          image: cleanedImg,
        };
      });

      try {
        const response = await api.get("/rooms");
        const apiRooms = response?.data?.data || response?.data?.room || [];
        if (Array.isArray(apiRooms) && apiRooms.length > 0) {
          // If PMS provides dynamic rates, optionally match to category
          const updatedCategories = categories.map((cat) => {
            const pmsMatch = apiRooms.find(
              (r) =>
                r.type === cat.type ||
                r.type === cat.name ||
                String(r.number) === String(cat.roomNumber)
            );
            if (pmsMatch && pmsMatch.dailyRate) {
              const rateVal = Number(pmsMatch.dailyRate);
              const usd = rateVal > 100 ? cat.price : rateVal || cat.price;
              const npr = rateVal > 100 ? rateVal : cat.priceNprApprox;
              return { ...cat, price: usd, priceNprApprox: npr };
            }
            return cat;
          });
          setRooms(updatedCategories);
          return;
        }
      } catch (apiErr) {
        console.warn("Using local room categories for modal:", apiErr);
      }

      setRooms(categories);
    } catch (err) {
      console.warn("Using fallback rooms for booking modal:", err);
      setRooms(
        fallbackRooms.map((r) => ({
          ...r,
          id: r.id,
          name: r.name,
          Noroom: 2,
          image: Array.isArray(r.image) ? r.image[0] : r.image,
        }))
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRoomSelect = (room) => {
    trackBookingClick("booking_modal_select", {
      room_name: room.name,
      room_type: room.name,
      room_id: room.slug || room.id,
      price: room.price,
      source_page: typeof window !== "undefined" ? window.location.pathname : "/",
      cta_text: "Select Room Modal",
    });
    // Close modal and navigate to booking page using normalized category slug
    onClose();
    navigate(`/book/${room.slug || room.id}`, {
      state: { roomDetails: room },
    });
  };

  const getAmenityIcon = (amenity) => {
    const icons = {
      wifi: <Wifi size={16} />,
      parking: <Car size={16} />,
      breakfast: <Coffee size={16} />,
      default: <Star size={16} />,
    };
    return icons[amenity.toLowerCase()] || icons.default;
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        {/* Backdrop */}
        <motion.div
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        />

        {/* Modal */}
        <motion.div
          className="relative w-full max-w-6xl max-h-[90vh] bg-white rounded-2xl shadow-2xl overflow-hidden"
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          transition={{ type: "spring", stiffness: 300, damping: 25 }}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                {t("modal.title")}
              </h2>
              <p className="text-gray-600 mt-1">{t("modal.subtitle")}</p>
            </div>
            <motion.button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
            >
              <X size={24} className="text-gray-500" />
            </motion.button>
          </div>

          {/* 10% Direct Discount Banner */}
          <div className="bg-gradient-to-r from-amber-500/15 via-[#FB6C01]/15 to-amber-500/15 border-b border-amber-300/40 px-6 py-2.5 flex items-center justify-between text-xs sm:text-sm">
            <div className="flex items-center gap-2 text-[#01366E] font-semibold">
              <span className="text-base">🎉</span>
              <span>
                {t("bookingModal.bannerText", "Direct Booking Privilege: 10% Discount is automatically applied to all rates below!")}
              </span>
            </div>
            <span className="hidden sm:inline-block bg-[#FB6C01] text-white text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
              {t("bookingModal.bestRateGuaranteed", "Book Direct & Save 10%")}
            </span>
          </div>

          {/* Content */}
          <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
            {loading && (
              <div className="flex items-center justify-center py-12">
                <motion.div
                  className="w-8 h-8 border-3 border-orange-500 border-t-transparent rounded-full"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                />
                <span className="ml-3 text-gray-600">{t("modal.load")}</span>
              </div>
            )}

            {error && (
              <div className="text-center py-12">
                <div className="text-red-500 text-lg mb-2">⚠️ Error</div>
                <p className="text-gray-600 mb-4">{error}</p>
                <motion.button
                  onClick={fetchRooms}
                  className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  {t("modal.try")}
                </motion.button>
              </div>
            )}

            {!loading && !error && rooms.length === 0 && (
              <div className="text-center py-12">
                <div className="text-gray-400 text-lg mb-2">🏨</div>
                <p className="text-gray-600">{t("modal.not")}</p>
              </div>
            )}

            {!loading && !error && rooms.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {rooms.map((room) => {
                  const catKey = String(room.id || room.slug || "").toLowerCase();
                  const isBudget = catKey.includes("budget") || catKey === "101" || catKey === "1";
                  const isDeluxe = catKey.includes("deluxe") || catKey === "201" || catKey === "2";
                  const roomName = isBudget ? t("homeRoomsData.budget.name", room.name) : isDeluxe ? t("homeRoomsData.deluxe.name", room.name) : t("homeRoomsData.family.name", room.name);
                  const roomBeds = isBudget ? t("homeRoomsData.budget.bed", room.beds) : isDeluxe ? t("homeRoomsData.deluxe.bed", room.beds) : t("homeRoomsData.family.bed", room.beds);
                  let roomDesc = isBudget ? t("homeRoomsData.budget.desc", room.description) : isDeluxe ? t("homeRoomsData.deluxe.desc", room.description) : t("homeRoomsData.family.desc", room.description);
                  if (roomDesc && (roomDesc.includes("#") || roomDesc.length > 250)) {
                    roomDesc = isBudget ? t("homeRoomsData.budget.desc", "Comfortable family room.") : isDeluxe ? t("homeRoomsData.deluxe.desc", "Air-conditioned boutique room.") : t("homeRoomsData.family.desc", "Spacious family suite.");
                  }

                  return (
                    <motion.div
                      key={room.id}
                      className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 cursor-pointer"
                      whileHover={{ y: -2, scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => {
                        handleRoomSelect(room);
                      }}
                      layout
                    >
                      {/* Room Image */}
                      <div className="relative h-48 overflow-hidden bg-slate-100">
                        <img
                          src={String((Array.isArray(room.image) ? room.image[0] : room.image) || "/changes_photo/deluxeRoom_ai.webp").replace(/\.jpeg$/i, ".webp")}
                          alt={roomName ? `${roomName} - Hotel Sherpa Soul Thamel Kathmandu` : "Hotel Sherpa Soul Room Thamel Kathmandu"}
                          loading="lazy"
                          decoding="async"
                          width="400"
                          height="240"
                          className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = "/changes_photo/deluxeRoom_ai.webp";
                          }}
                        />
                        <div className="absolute top-3 left-3 bg-gradient-to-r from-[#FB6C01] to-amber-600 text-white px-2.5 py-1 rounded-full text-xs font-bold shadow flex items-center gap-1 border border-amber-300/30">
                          <span>🏷️</span> {t("bookingModal.directOff", "10% Direct OFF")}
                        </div>
                      </div>

                      {/* Room Details */}
                      <div className="p-4">
                        <div className="flex items-start justify-between mb-2">
                          <h3 className="text-lg font-semibold text-gray-900 line-clamp-1">
                            {roomName}
                          </h3>
                          {room.rating && (
                            <div className="flex items-center text-yellow-500">
                              <Star size={14} fill="currentColor" />
                              <span className="text-sm text-gray-600 ml-1">
                                {room.rating}
                              </span>
                            </div>
                          )}
                        </div>

                        <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                          {roomDesc}
                        </p>

                        {/* Room Info */}
                        <div className="flex items-center gap-4 mb-3 text-sm text-gray-600">
                          {typeof room.guests !== "undefined" && (
                            <div className="flex items-center gap-1">
                              <Users size={14} />
                              <span>{room.guests}</span>
                            </div>
                          )}
                          {roomBeds && (
                            <div className="flex items-center gap-1">
                              <Bed size={14} />
                              <span>{roomBeds}</span>
                            </div>
                          )}
                          <div className="flex items-center gap-1 text-amber-700 font-semibold">
                            <span>🔥</span>
                            <span>{t("roomsCard.onlyLeft", "2 rooms available")}</span>
                          </div>
                        </div>

                        {/* Amenities */}
                        {room.amenities && room.amenities.length > 0 && (
                          <div className="flex flex-wrap gap-2 mb-3">
                            {room.amenities
                              .slice(0, 3)
                              .map((amenity, index) => (
                                <div
                                  key={index}
                                  className="flex items-center gap-1 bg-blue-50 text-[#01366E] px-2 py-1 rounded-md text-xs font-medium"
                                >
                                  {getAmenityIcon(amenity)}
                                  <span>{amenity}</span>
                                </div>
                              ))}
                            {room.amenities.length > 3 && (
                              <span className="text-xs text-gray-500 px-2 py-1">
                                +{room.amenities.length - 3} more
                              </span>
                            )}
                          </div>
                        )}

                        {/* Price */}
                        <div className="flex items-center justify-between">
                          <div>
                            {room.price && (
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <span className="line-through text-gray-400 text-xs">${room.price}</span>
                                  <span className="text-lg font-bold text-[#FB6C01]">
                                    ${Math.round(room.price * 0.9)} USD
                                  </span>
                                  <span className="text-xs font-normal text-gray-500">
                                    {t("roomsCard.perNight", "/ night")}
                                  </span>
                                </div>
                                <div className="text-[10px] font-bold text-emerald-600">
                                  {t("bookingModal.discountApplied", "10% Direct Discount Applied")}
                                </div>
                                <div className="text-xs font-semibold text-amber-700">
                                  ~{formatNpr(room.price * 0.9)}
                                </div>
                              </div>
                            )}
                          </div>
                          <motion.button
                            className="px-4 py-2 rounded-lg text-sm font-semibold transition-colors bg-[#01366E] text-white hover:bg-[#072340] shadow"
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRoomSelect(room);
                            }}
                          >
                            {t("modal.book")}
                          </motion.button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}

            {/* Modal Legal & Guide Links */}
            <div className="mt-4 pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between text-[11px] text-gray-500 gap-2">
              <span className="font-medium text-emerald-700">✓ Best Rate Guarantee (10% Off Direct Booking)</span>
              <div className="flex items-center gap-3">
                <a href="/guest-guide" onClick={onClose} className="hover:text-[#FB6C01] underline">
                  Guest Guide
                </a>
                <a href="/terms" onClick={onClose} className="hover:text-[#FB6C01] underline">
                  Terms
                </a>
                <a href="/privacy" onClick={onClose} className="hover:text-[#FB6C01] underline">
                  Privacy Policy
                </a>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default BookingModal;
