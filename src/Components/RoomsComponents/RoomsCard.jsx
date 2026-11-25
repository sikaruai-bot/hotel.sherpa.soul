import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { BedIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import api from "../Utils/api";

import { rooms as defaultFallbackRooms } from "../HelperComponents/RoomsData";
import { useCMS } from "../../Context/CMSContext";
import { useExchangeRate } from "../../Hooks/useExchangeRate";
import { trackBookingClick } from "../Analytics/pixelEvents";

const RoomsCard = () => {
  const { rooms: cmsRooms, media, sitePhotos } = useCMS();
  const { formatNpr } = useExchangeRate();
  const fallbackRooms = cmsRooms && cmsRooms.length > 0 ? cmsRooms : defaultFallbackRooms;
  const [rooms, setRooms] = useState(fallbackRooms);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const roomsPerPage = 9;
  const { t } = useTranslation();

  const fetchRooms = async () => {
    try {
      if (!rooms || rooms.length === 0) {
        setLoading(true);
      }
      setError(null);
      // Strictly present the 3 room categories:
      // 1. Budget Family Room
      // 2. Deluxe Room
      // 3. Family Room
       const categories = fallbackRooms.map((cat) => {
         let rawImg = Array.isArray(cat.image) ? cat.image[0] : cat.image;
         // Only use sitePhotos if cat.image is missing or empty
         if (!rawImg || rawImg.trim() === "") {
           const idStr = String(cat.id || cat.slug || "").toLowerCase();
           if ((idStr.includes("budget") || idStr === "203" || idStr === "303" || idStr === "101") && sitePhotos?.roomCard_budget) rawImg = sitePhotos.roomCard_budget;
           else if ((idStr.includes("deluxe") || idStr === "201" || idStr === "301") && sitePhotos?.roomCard_deluxe) rawImg = sitePhotos.roomCard_deluxe;
           else if ((idStr.includes("family") || idStr === "202" || idStr === "302") && sitePhotos?.roomCard_family) rawImg = sitePhotos.roomCard_family;
         }

         const cleanedImg = typeof rawImg === "string" ? rawImg.replace(/\.jpeg$/i, ".webp") : rawImg;
         return {
           ...cat,
           id: cat.id,
           roomNumber: cat.roomNumber,
           name: cat.name,
           Noroom: 2,
           image: cleanedImg,
         };
       });

      try {
        const { data } = await api.get("/rooms");
        if (data && data.success && Array.isArray(data.data) && data.data.length > 0) {
          // If PMS provides dynamic rates, optionally match to the categories
          const updatedCategories = categories.map((cat) => {
            const pmsMatch = data.data.find(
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
        console.warn("Using local room categories:", apiErr);
      }

      setRooms(categories);
    } catch (err) {
      console.warn("Using fallback room inventory:", err);
      setRooms(fallbackRooms.map((r) => ({ ...r, Noroom: 2 })));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, [cmsRooms]);

  // Auto-reload every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (!loading) {
        fetchRooms();
      }
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [loading]);

  // Pagination logic
  const indexOfLastRoom = currentPage * roomsPerPage;
  const indexOfFirstRoom = indexOfLastRoom - roomsPerPage;
  const currentRooms = rooms.slice(indexOfFirstRoom, indexOfLastRoom);
  const totalPages = Math.ceil(rooms.length / roomsPerPage);

  const getAmenityLabel = (amenity) => {
    if (!amenity) return "";
    const key = amenity.toLowerCase().replace(/[^a-z0-9]/g, "_");
    return t(`roomAmenities.${key}`, amenity);
  };

  // Loading Screen Component
  const LoadingScreen = () => (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-8 md:py-16">
      <div className="text-center mb-12 px-4">
        <p className="text-xs text-amber-600 uppercase tracking-[0.3em] mb-3 font-medium">
          {t("room.title1")}
        </p>
        <h2 className="text-3xl md:text-5xl lg:text-6xl font-light text-gray-900 mb-4">
          {t("room.title2")}
        </h2>
        <p className="text-gray-600 max-w-2xl mx-auto text-sm md:text-base mb-2">
          {t("room.desc")}
        </p>
      </div>

      <div className="flex justify-center items-center min-h-[400px]">
        <div className="text-center">
          <div className="relative">
            {/* Animated Hotel Icon */}
            <div className="w-24 h-24 mx-auto mb-6 relative">
              <div className="absolute inset-0 bg-gradient-to-r from-amber-400 to-amber-600 rounded-lg animate-pulse"></div>
              <div className="absolute inset-2 bg-white rounded-md flex items-center justify-center">
                <svg
                  className="w-12 h-12 text-amber-600 animate-bounce"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M12 2L2 7v15h20V7l-10-5zM12 4.236L19 8v11H5V8l7-3.764zM7 10h10v2H7v-2zm0 4h10v2H7v-2z" />
                </svg>
              </div>
            </div>

            {/* Loading Spinner */}
            <div className="flex justify-center mb-4">
              <div className="relative">
                <div className="w-12 h-12 border-4 border-amber-200 border-t-amber-600 rounded-full animate-spin"></div>
                <div
                  className="absolute inset-0 w-12 h-12 border-4 border-transparent border-t-amber-400 rounded-full animate-spin"
                  style={{ animationDelay: "0.5s" }}
                ></div>
              </div>
            </div>

            <h3 className="text-xl font-medium text-gray-900 mb-2 animate-pulse">
              Loading Rooms...
            </h3>
            <p className="text-gray-600 text-sm">
              Please wait while we fetch the latest room availability
            </p>

            {/* Animated Dots */}
            <div className="flex justify-center mt-4 space-x-1">
              <div
                className="w-2 h-2 bg-amber-600 rounded-full animate-bounce"
                style={{ animationDelay: "0ms" }}
              ></div>
              <div
                className="w-2 h-2 bg-amber-600 rounded-full animate-bounce"
                style={{ animationDelay: "150ms" }}
              ></div>
              <div
                className="w-2 h-2 bg-amber-600 rounded-full animate-bounce"
                style={{ animationDelay: "300ms" }}
              ></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // Error Screen Component
  const ErrorScreen = () => (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-8 md:py-16">
      <div className="text-center mb-12 px-4">
        <p className="text-xs text-amber-600 uppercase tracking-[0.3em] mb-3 font-medium">
          {t("room.title1")}
        </p>
        <h2 className="text-3xl md:text-5xl lg:text-6xl font-light text-gray-900 mb-4">
          {t("room.title2")}
        </h2>
      </div>

      <div className="flex justify-center items-center min-h-[400px]">
        <div className="text-center max-w-md mx-auto px-4">
          <div className="w-20 h-20 mx-auto mb-6 bg-red-100 rounded-full flex items-center justify-center">
            <svg
              className="w-10 h-10 text-red-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
              />
            </svg>
          </div>
          <h3 className="text-xl font-medium text-gray-900 mb-2">
            Unable to Load Rooms
          </h3>
          <p className="text-gray-600 text-sm mb-6">{error}</p>
          <button
            onClick={fetchRooms}
            className="px-6 py-3 bg-gradient-to-r from-amber-600 to-amber-700 text-white rounded-lg font-medium hover:from-amber-700 hover:to-amber-800 transition-all duration-300 transform hover:scale-105"
          >
            Try Again
          </button>
        </div>
      </div>
    </div>
  );

  // Show loading screen while loading
  if (loading) {
    return <LoadingScreen />;
  }

  // Show error screen if there's an error
  if (error) {
    return <ErrorScreen />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-8 md:py-16">
      <div className="text-center mb-12 px-4">
        <p className="text-xs text-[#FB6C01] uppercase tracking-[0.3em] mb-3 font-semibold">
          {t("room.title1")}
        </p>
        <h2 className="text-3xl md:text-5xl lg:text-6xl font-bold text-[#01366E] mb-4">
          {t("room.title2")}
        </h2>
        <p className="text-gray-600 max-w-2xl mx-auto text-sm md:text-base mb-2">
          {t("room.desc")}
        </p>
        <p className="text-gray-500 text-sm">
          {t("roomsCard.categoriesAvailable", "3 Room Categories Available")}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 max-w-7xl mx-auto px-4">
        {currentRooms.map((room, index) => {
          const rawImg = Array.isArray(room.image)
            ? (typeof room.image[0] === "string" ? room.image[0] : room.image[0]?.url)
            : (typeof room.image === "string" ? room.image : room.image?.url) || "/changes_photo/deluxeRoom_ai.webp";
          const displayImage = String(rawImg).replace(/\.jpeg$/i, ".webp");

          const catKey = String(room.id || room.slug || "").toLowerCase();
          const isBudget = catKey.includes("budget") || catKey === "101" || catKey === "1";
          const isDeluxe = catKey.includes("deluxe") || catKey === "201" || catKey === "2";
          const roomName = isBudget ? t("homeRoomsData.budget.name", room.name) : isDeluxe ? t("homeRoomsData.deluxe.name", room.name) : t("homeRoomsData.family.name", room.name);
          const roomOccupancy = isBudget ? t("homeRoomsData.budget.occupancy", room.occupancy) : isDeluxe ? t("homeRoomsData.deluxe.occupancy", room.occupancy) : t("homeRoomsData.family.occupancy", room.occupancy);
          const roomBeds = isBudget ? t("homeRoomsData.budget.bed", room.beds) : isDeluxe ? t("homeRoomsData.deluxe.bed", room.beds) : t("homeRoomsData.family.bed", room.beds);
          let roomDesc = isBudget ? t("homeRoomsData.budget.desc", room.description) : isDeluxe ? t("homeRoomsData.deluxe.desc", room.description) : t("homeRoomsData.family.desc", room.description);
          if (roomDesc && (roomDesc.includes("#") || roomDesc.length > 250)) {
            roomDesc = isBudget ? t("homeRoomsData.budget.desc", "Comfortable and budget-friendly family room.") : isDeluxe ? t("homeRoomsData.deluxe.desc", "Air-conditioned boutique room with king-size bed.") : t("homeRoomsData.family.desc", "Spacious family suite featuring air conditioning.");
          }

          return (
            <div
              key={room.id}
              className="group relative bg-white rounded-2xl shadow-md transition duration-200 ease-out overflow-hidden transform hover:shadow-lg hover:-translate-y-1"
              style={{
                animationDelay: `${index * 100}ms`,
                animation: "fadeInUp 0.8s ease-out forwards",
                willChange: "transform, box-shadow",
                pointerEvents: "auto",
              }}
            >
              {/* Main Image */}
              <div className="relative h-48 sm:h-56 lg:h-64 overflow-hidden bg-slate-100">
                {displayImage && displayImage.endsWith(".mp4") ? (
                  <video
                    src={displayImage}
                    className="w-full h-full object-cover"
                    autoPlay
                    loop
                    muted
                    playsInline
                  />
                ) : (
                  <img
                    src={displayImage}
                    alt={`${roomName} - Hotel Sherpa Soul Kathmandu`}
                    className="w-full h-full object-cover transform transition duration-300 ease-out group-hover:scale-105"
                    loading="lazy"
                    decoding="async"
                    width="400"
                    height="256"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = "/changes_photo/deluxeRoom_ai.webp";
                    }}
                  />
                )}

                {/* Price Badge */}
                <div className="absolute top-4 right-4 bg-[#01366E]/95 backdrop-blur-md text-white px-3.5 py-1.5 rounded-xl shadow-lg flex flex-col items-end">
                  <div className="flex items-center gap-1.5">
                    <span className="text-gray-300 line-through text-xs">${room.price}</span>
                    <span className="text-[#FB6C01] font-bold text-sm sm:text-base">
                      ${Math.round(room.price * 0.9)} USD
                    </span>
                    <span className="text-xs font-normal opacity-80">{t("roomsCard.perNight", "/ night")}</span>
                  </div>
                  <span className="text-amber-200 text-xs font-medium">
                    ~{formatNpr(room.price * 0.9)}
                  </span>
                </div>

                {/* Urgency Trigger Badge */}
                <div className="absolute top-4 left-4 bg-gradient-to-r from-amber-600 to-orange-600 text-white px-3 py-1 rounded-full text-xs font-bold shadow-lg flex items-center gap-1 z-10">
                  <span>🔥</span> {t("roomsCard.onlyLeft", "Only 2 rooms left!")}
                </div>

                {/* Subtle Gradient Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent pointer-events-none" />
              </div>

              {/* Content */}
              <div className="relative p-5 sm:p-6 space-y-4">
                <div>
                  <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2 group-hover:text-[#01366E] transition-colors duration-300">
                    {roomName}
                  </h3>

                  <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600 mb-3">
                    <span className="flex items-center gap-1 font-semibold text-gray-800">
                      <svg
                        className="w-4 h-4 text-[#FB6C01]"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
                          clipRule="evenodd"
                        />
                      </svg>
                      {roomOccupancy}
                    </span>
                    <span className="text-gray-400">•</span>
                    <span className="flex items-center gap-1">
                      <svg
                        className="w-4 h-4 text-[#01366E]"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M4 4a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2H4zm0 2v8h12V6H4z"
                          clipRule="evenodd"
                        />
                      </svg>
                      {room.size}
                    </span>
                  </div>

                  <div className="flex items-center gap-4">
                    <p className="text-sm font-semibold text-[#01366E] mb-2 leading-relaxed">
                      {roomBeds}
                    </p>
                  </div>

                  <p className="text-sm text-gray-600 leading-relaxed line-clamp-2">
                    {roomDesc}
                  </p>
                </div>

                {/* Amenities */}
                <div className="flex flex-wrap gap-1">
                  {room.amenities && room.amenities.slice(0, 3).map((amenity, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 bg-blue-50 text-[#01366E] text-xs font-medium rounded-full border border-blue-100"
                    >
                      {getAmenityLabel(amenity)}
                    </span>
                  ))}
                </div>

                {/* Price Display */}
                <div className="flex items-baseline justify-between pt-1">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-slate-500 line-through">${room.price}</span>
                      <span className="text-xl font-bold text-[#01366E]">
                        ${Math.round(room.price * 0.9)} USD
                      </span>
                      <span className="text-xs text-gray-500">{t("roomsCard.perNight", "/ night")}</span>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-700 block">
                      {t("roomsCard.directOff", "10% Direct OFF")}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                    ~{formatNpr(room.price * 0.9)}
                  </span>
                </div>

                 {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-3 pt-3 border-t border-gray-100">
                  <Link
                    to={`/room/${room.slug || room.id}`}
                    onClick={() =>
                      trackBookingClick("rooms_page_details", {
                        room_name: room.name,
                        room_type: room.name,
                        room_id: room.slug || room.id,
                        price: room.price,
                        source_page: "/rooms",
                        cta_text: t("room.details"),
                      })
                    }
                    className="flex-1"
                  >
                    <button
                      className="w-full px-4 py-2.5 border text-sm rounded-lg font-medium transition-all duration-300 border-[#01366E] text-[#01366E] hover:bg-blue-50 hover:shadow-md"
                    >
                      {t("room.details")}
                    </button>
                  </Link>
                  <Link
                    to={`/book/${room.slug || room.id}`}
                    onClick={() =>
                      trackBookingClick("rooms_page_book_card", {
                        room_name: room.name,
                        room_type: room.name,
                        room_id: room.slug || room.id,
                        price: room.price,
                        source_page: "/rooms",
                        cta_text: t("room.book"),
                      })
                    }
                    className="flex-1"
                  >
                    <button
                      className="w-full px-4 py-2.5 text-white rounded-lg font-medium text-sm transition-all duration-300 transform bg-[#01366E] hover:bg-[#072340] hover:shadow-lg hover:scale-105"
                    >
                      {t("room.book")}
                    </button>
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Enhanced Pagination */}
      {totalPages > 1 && (
        <div className="mt-16 flex justify-center items-center space-x-2 px-4">
          <button
            onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
            className="p-2 rounded-full border border-gray-300 text-gray-600 hover:bg-blue-50 hover:border-[#01366E] disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 19l-7-7 7-7"
              />
            </svg>
          </button>

          {Array.from({ length: totalPages }).map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentPage(index + 1)}
              className={`w-10 h-10 text-sm rounded-full border transition-all duration-300 ${
                currentPage === index + 1
                  ? "bg-[#01366E] text-white border-[#01366E] shadow-lg"
                  : "bg-white text-gray-700 border-gray-300 hover:bg-blue-50 hover:border-[#01366E]"
              }`}
            >
              {index + 1}
            </button>
          ))}

          <button
            onClick={() =>
              setCurrentPage((prev) => Math.min(prev + 1, totalPages))
            }
            disabled={currentPage === totalPages}
            className="p-2 rounded-full border border-gray-300 text-gray-600 hover:bg-blue-50 hover:border-[#01366E] disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 5l7 7-7 7"
              />
            </svg>
          </button>
        </div>
      )}

      {/* Helpful links for guests */}
      <div className="max-w-4xl mx-auto mt-14 px-4 text-center">
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-left">
            <h4 className="font-bold text-[#01366E] text-sm sm:text-base">Planning Your Stay at Hotel Sherpa Soul?</h4>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">Read our check-in policies, quiet hours, shared kitchen etiquette, and privacy disclosures.</p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Link to="/guest-guide" className="px-4 py-2 bg-slate-100 hover:bg-[#FB6C01] hover:text-white text-slate-800 text-xs font-bold rounded-xl transition-all">
              Guest Guide &amp; Rules &rarr;
            </Link>
            <Link to="/privacy" className="px-4 py-2 bg-slate-100 hover:bg-[#01366E] hover:text-white text-slate-800 text-xs font-bold rounded-xl transition-all">
              Privacy Policy &rarr;
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RoomsCard;
