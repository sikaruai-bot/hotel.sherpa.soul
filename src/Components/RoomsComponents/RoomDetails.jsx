import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { rooms as defaultRooms } from "../HelperComponents/RoomsData";
import {
  ChevronLeft,
  MapPin,
  Users,
  Bed,
  Calendar,
  Star,
  Wifi,
  Car,
  Coffee,
  Utensils,
  ArrowRight,
  CreditCard,
  Wind,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import api from "../Utils/api";
import { trackMetaEvent, trackBookingClick } from "../Analytics/pixelEvents";
import { useCMS } from "../../Context/CMSContext";
import { useExchangeRate } from "../../Hooks/useExchangeRate";
import { EMERGENCY_FALLBACK_RATE } from "../../Services/exchangeRateService";

export default function RoomDetail() {
  const { id } = useParams();
  const { rooms: cmsRooms } = useCMS();
  const { formatNpr } = useExchangeRate();
  const rooms = cmsRooms && cmsRooms.length > 0 ? cmsRooms : defaultRooms;
  const findMatchingRoom = (targetId) => {
    const raw = String(targetId || "").toLowerCase().trim();

    const isDeluxeObj = (r) => {
      if (!r) return false;
      const idStr = String(r.id || r.slug || r.name || r.type || "").toLowerCase();
      const numStr = String(r.roomNumber || "");
      const phys = Array.isArray(r.availablePhysicalRooms) ? r.availablePhysicalRooms : [];
      return idStr.includes("deluxe") || numStr === "201" || numStr === "301" || phys.includes("201") || phys.includes("301");
    };

    const isFamilyObj = (r) => {
      if (!r) return false;
      const idStr = String(r.id || r.slug || r.name || r.type || "").toLowerCase();
      const numStr = String(r.roomNumber || "");
      const phys = Array.isArray(r.availablePhysicalRooms) ? r.availablePhysicalRooms : [];
      return (idStr.includes("family") && !idStr.includes("budget")) || numStr === "202" || numStr === "302" || phys.includes("202") || phys.includes("302");
    };

    const isBudgetObj = (r) => {
      if (!r) return false;
      const idStr = String(r.id || r.slug || r.name || r.type || "").toLowerCase();
      const numStr = String(r.roomNumber || "");
      const phys = Array.isArray(r.availablePhysicalRooms) ? r.availablePhysicalRooms : [];
      return idStr.includes("budget") || numStr === "203" || numStr === "303" || numStr === "101" || phys.includes("203") || phys.includes("303");
    };

    // Deluxe Category
    if (raw.includes("deluxe") || raw === "201" || raw === "301" || raw === "2") {
      const match = rooms.find(isDeluxeObj) || defaultRooms.find(isDeluxeObj);
      return match || defaultRooms.find(r => r.slug === "deluxe-room");
    }

    // Family Category (AC, non-budget)
    if ((raw.includes("family") && !raw.includes("budget")) || raw === "202" || raw === "302" || raw === "3") {
      const match = rooms.find(isFamilyObj) || defaultRooms.find(isFamilyObj);
      return match || defaultRooms.find(r => r.slug === "family-room");
    }

    // Budget Family Category
    if (raw.includes("budget") || raw === "203" || raw === "303" || raw === "101" || raw === "1") {
      const match = rooms.find(isBudgetObj) || defaultRooms.find(isBudgetObj);
      return match || defaultRooms.find(r => r.slug === "budget-family-room");
    }

    // Exact matching for other custom IDs
    const exactMatch = rooms.find(r => String(r.id || r.slug || "").toLowerCase() === raw) || defaultRooms.find(r => String(r.id || r.slug || "").toLowerCase() === raw);
    if (exactMatch) return exactMatch;

    // Final defensive fallback by stable data lookup (Budget Family), NOT array index
    return defaultRooms.find(isBudgetObj) || defaultRooms[0];
  };

  const localDefault = findMatchingRoom(id);
  const [room, setRoom] = useState(localDefault);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { t } = useTranslation();

  // helper to clean array
  const cleanArray = (arr) => {
    if (!Array.isArray(arr)) return [];
    return arr
      .flatMap((item) =>
        item
          .replace(/^"|"$/g, "")
          .split(",")
          .map((v) => v.trim().replace(/^"|"$/g, ""))
      )
      .filter(Boolean);
  };

  useEffect(() => {
    const fetchRoom = async () => {
      try {
        const localMatch = findMatchingRoom(id);

        try {
          const response = await api.get("/rooms");
          if (
            response.data &&
            response.data.success &&
            Array.isArray(response.data.data)
          ) {
            const pmsRoom = response.data.data.find(
              (r) =>
                String(r.number) === String(id) || String(r.id) === String(id)
            );
            if (pmsRoom) {
              const rateVal = Number(pmsRoom.dailyRate) || 0;
              const resolvedUsd =
                rateVal > 100
                  ? localMatch.price || Math.round(rateVal / EMERGENCY_FALLBACK_RATE)
                  : rateVal || localMatch.price || 20;
              const resolvedNpr =
                rateVal > 100
                  ? rateVal
                  : localMatch.priceNprApprox || Math.round(resolvedUsd * EMERGENCY_FALLBACK_RATE);

              setRoom({
                ...localMatch,
                id: localMatch.id,
                roomNumber: localMatch.roomNumber,
                name: localMatch.name,
                price: resolvedUsd,
                priceNprApprox: resolvedNpr,
                guests: pmsRoom.capacity || localMatch.guests,
                status: pmsRoom.status,
                availableRooms: 2,
              });
              return;
            }
          }
        } catch (apiErr) {
          console.warn("Using local room inventory:", apiErr);
        }

        setRoom(localMatch);
      } catch (error) {
        console.error("Error setting room details:", error);
        setRoom(localMatch);
      } finally {
        setLoading(false);
      }
    };

    fetchRoom();
  }, [id, cmsRooms]);


  useEffect(() => {
    if (!room) return;

    trackMetaEvent("ViewContent", {
      content_ids: [String(room.roomNumber || room.id || room.slug || "deluxe-room")],
      content_name: room.name,
      content_type: "product",
      value: Number(room.price) || 0,
      currency: "USD",
    });
  }, [room]);

  // 🔹 Loading screen
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-indigo-50">
        <div className="text-center">
          {/* Animated spinner */}
          <div className="relative mb-8">
            <div className="w-16 h-16 mx-auto border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
            <div className="absolute inset-0 w-16 h-16 mx-auto border-4 border-transparent border-r-indigo-400 rounded-full animate-ping opacity-30"></div>
          </div>

          {/* Loading content with staggered animations */}
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-gray-800 animate-pulse">
              {t("loading", "Loading room details...")}
            </h2>

            <p className="text-gray-600 animate-pulse delay-300">
              {t("pleasewait", "Please wait")}
            </p>

            {/* Progress dots */}
            <div className="flex justify-center space-x-2 mt-6">
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce delay-100"></div>
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce delay-200"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }
  // 🔹 No room found
  if (!room) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            Room not found
          </h2>
          <p className="text-gray-600">
            The room you're looking for doesn't exist.
          </p>
        </div>
      </div>
    );
  }

  // Handle both single image and array of images safely
  const rawImages = Array.isArray(room.image)
    ? room.image
    : room.image
    ? [room.image]
    : ["/changes_photo/deluxeRoom_ai.webp"];

  const images = rawImages
    .map((img) => {
      const src = typeof img === "object" ? img.url || img.src : img;
      return typeof src === "string"
        ? src.replace(/\.jpeg$/i, ".webp")
        : "/changes_photo/deluxeRoom_ai.webp";
    })
    .filter(Boolean);

  const nextImage = () =>
    setCurrentImageIndex((prev) => (prev + 1) % images.length);

  const prevImage = () =>
    setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);

  const goToImage = (index) => setCurrentImageIndex(index);

  const getAmenityIcon = (amenity) => {
    const amenityLower = amenity.toLowerCase();
    if (
      amenityLower.includes("air condition") ||
      amenityLower.includes("ac") ||
      amenityLower.includes("conditioning")
    )
      return <Wind className="w-4 h-4 text-[#01366E]" />;
    if (amenityLower.includes("wifi") || amenityLower.includes("internet"))
      return <Wifi className="w-4 h-4" />;
    if (amenityLower.includes("parking") || amenityLower.includes("car"))
      return <Car className="w-4 h-4" />;
    if (amenityLower.includes("coffee") || amenityLower.includes("tea"))
      return <Coffee className="w-4 h-4" />;
    if (amenityLower.includes("dining") || amenityLower.includes("restaurant") || amenityLower.includes("kitchen"))
      return <Utensils className="w-4 h-4" />;
    return <Star className="w-4 h-4" />;
  };

  const handleBookRoom = () => {
    trackBookingClick("room_details_page", {
      room_name: roomName || room?.name,
      room_type: roomName || room?.name,
      room_id: room?.slug || room?.id || id,
      price: room?.price,
      source_page: `/room/${id}`,
      cta_text: t("roomdetails.buttons.book", "Book This Room"),
    });
    navigate(`/book/${room?.slug || room?.id || id}`);
  };

  const catKey = String(room?.slug || room?.id || room?.roomNumber || id || "").toLowerCase();
  const isBudget = catKey.includes("budget") || catKey === "203" || catKey === "303" || catKey === "101" || catKey === "1";
  const isDeluxe = catKey.includes("deluxe") || catKey === "201" || catKey === "301" || catKey === "2";
  const roomName = isBudget ? t("homeRoomsData.budget.name", room.name) : isDeluxe ? t("homeRoomsData.deluxe.name", room.name) : t("homeRoomsData.family.name", room.name);
  const roomOccupancy = isBudget ? t("homeRoomsData.budget.occupancy", room.occupancy) : isDeluxe ? t("homeRoomsData.deluxe.occupancy", room.occupancy) : t("homeRoomsData.family.occupancy", room.occupancy);
  const roomBeds = isBudget ? t("homeRoomsData.budget.bed", room.beds) : isDeluxe ? t("homeRoomsData.deluxe.bed", room.beds) : t("homeRoomsData.family.bed", room.beds);
  let roomDesc = isBudget ? t("homeRoomsData.budget.desc", room.description) : isDeluxe ? t("homeRoomsData.deluxe.desc", room.description) : t("homeRoomsData.family.desc", room.description);
  if (roomDesc && (roomDesc.includes("#") || roomDesc.length > 300)) {
    roomDesc = isBudget ? t("homeRoomsData.budget.desc", "A comfortable, budget-friendly family room.") : isDeluxe ? t("homeRoomsData.deluxe.desc", "Air-conditioned boutique room with king-size bed.") : t("homeRoomsData.family.desc", "Spacious family suite featuring air conditioning.");
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Enhanced Hero Section with Carousel */}
      <div className="relative w-full h-[400px] md:h-[600px] overflow-hidden bg-black">
        <div className="relative w-full h-full">
          <img
            src={images[currentImageIndex] || "/room1/room.webp"}
            alt={`${room?.name || "Room"} at Hotel Sherpa Soul, Kathmandu - View ${currentImageIndex + 1}`}
            className="w-full h-full object-cover transition-opacity duration-500"
            loading="eager"
            fetchPriority="high"
            decoding="async"
            width="1200"
            height="600"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = "/changes_photo/deluxeRoom_ai.webp";
            }}
          />

          <div className="z-50 absolute top-8 left-6">
            <button
              className="flex items-center gap-2 bg-white/90 backdrop-blur-sm px-6 py-2 rounded-2xl hover:bg-white transition-all duration-200 shadow-lg"
              onClick={() => navigate(-1)}
            >
              <ChevronLeft className="w-5 h-5" />
              <span className="font-bold">{t("roomdetails.back")}</span>
            </button>
          </div>

          {/* Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20"></div>

          {/* Navigation Arrows (only show if multiple images) */}
          {images.length > 1 && (
            <>
              <button
                onClick={prevImage}
                className="absolute left-4 top-1/2 -translate-y-1/2 z-20 bg-black/50 hover:bg-black/70 text-white p-3 rounded-full transition-all duration-200 backdrop-blur-sm"
                aria-label="Previous image"
              >
                <svg
                  className="w-6 h-6"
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
              <button
                onClick={nextImage}
                className="absolute right-4 top-1/2 -translate-y-1/2 z-20 bg-black/50 hover:bg-black/70 text-white p-3 rounded-full transition-all duration-200 backdrop-blur-sm"
                aria-label="Next image"
              >
                <svg
                  className="w-6 h-6"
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
            </>
          )}

          {/* Image Thumbnail Indicators */}
          {images.length > 1 && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center space-x-2 bg-black/50 backdrop-blur-md px-3 py-1.5 rounded-2xl z-20 max-w-[90vw] overflow-x-auto">
              {images.map((thumbSrc, index) => (
                <button
                  key={index}
                  onClick={() => goToImage(index)}
                  className={`w-10 h-7 sm:w-14 sm:h-9 rounded-lg overflow-hidden border-2 transition-all duration-200 flex-shrink-0 ${
                    index === currentImageIndex
                      ? "border-[#FB6C01] scale-105 shadow-md ring-2 ring-orange-400/50"
                      : "border-white/50 opacity-60 hover:opacity-100"
                  }`}
                  aria-label={`Go to image ${index + 1}`}
                >
                  <img
                    src={thumbSrc}
                    alt={`Preview ${index + 1}`}
                    className="w-full h-full object-cover"
                    loading="lazy"
                    decoding="async"
                    width="56"
                    height="36"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = "/changes_photo/deluxeRoom_ai.webp";
                    }}
                  />
                </button>
              ))}
            </div>
          )}

          {/* Room Title Overlay */}
          <div className="absolute bottom-8 left-8 text-white max-w-4xl">
            <h1 className="text-4xl md:text-5xl font-bold mb-4">{roomName} in Thamel, Kathmandu</h1>
            <div className="flex flex-wrap gap-6 text-base md:text-lg opacity-90">
              <span className="flex items-center gap-2">
                <Users className="w-5 h-5 text-[#FB6C01]" />
                {roomOccupancy}
              </span>
              <span className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-[#FB6C01]" />
                {room.size}
              </span>
              <span className="flex items-center gap-2">
                <Bed className="w-5 h-5 text-[#FB6C01]" />
                {roomBeds}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 lg:px-8 py-12">
        {/* Price and Book Button Section */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-8 mb-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="text-center md:text-left">
                <div className="flex flex-wrap items-baseline gap-3 mb-2">
                  <span className="text-xl text-gray-400 line-through">
                    ${room.price}
                  </span>
                  <span className="text-3xl sm:text-4xl font-extrabold text-[#01366E]">
                    ${Math.round(room.price * 0.9)} USD
                  </span>
                  <span className="text-xl sm:text-2xl font-bold text-amber-600">
                    (~{formatNpr(room.price * 0.9)})
                  </span>
                  <span className="text-base sm:text-lg text-gray-500 font-medium">{t("roomsCard.perNight", "/ night")}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
                  <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full text-xs font-bold bg-[#FB6C01] text-white">
                    🏷️ 10% Direct OFF
                  </span>
                  <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
                    <span>🔥</span> {t("roomsCard.onlyLeft", "Only 2 rooms left!")}
                  </span>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                    {t("roomdetails.nepaliRate", "Nepali Guests:")} ~{formatNpr(room.price * 0.9)}
                  </span>
                  <span>• {t("roomdetails.bestDirectRate", "Best direct rate guaranteed")}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <button
                onClick={handleBookRoom}
                className="group bg-[#01366E] hover:bg-[#072340] text-white font-bold py-4 px-8 rounded-xl transition-all duration-300 transform hover:scale-105 hover:shadow-xl flex items-center justify-center gap-3 shadow-md"
              >
                <CreditCard className="w-5 h-5 text-[#FB6C01]" />
                {t("roomdetails.buttons.book")}
                <ArrowRight className="w-5 h-5 text-[#FB6C01] group-hover:translate-x-1 transition-transform duration-300" />
              </button>

              <button
                onClick={handleBookRoom}
                className="border-2 border-[#01366E] text-[#01366E] hover:bg-blue-50 font-semibold py-4 px-6 rounded-xl transition-all duration-300 flex items-center justify-center gap-2"
              >
                <Calendar className="w-5 h-5 text-[#FB6C01]" />
                {t("roomdetails.buttons.check")}
              </button>
            </div>
          </div>
        </div>

        {/* Room Details - Full Width */}
        <div className="space-y-8">
          {/* Interactive Tab Navigation */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="flex border-b border-gray-200">
              {[
                {
                  id: "overview",
                  label: t("roomdetails.tabs.overview", "Overview"),
                  icon: <Star className="w-4 h-4" />,
                },
                {
                  id: "amenities",
                  label: t("roomdetails.tabs.amenities", "Amenities"),
                  icon: <Wifi className="w-4 h-4" />,
                },
                {
                  id: "features",
                  label: t("roomdetails.tabs.features", "Features"),
                  icon: <Calendar className="w-4 h-4" />,
                },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-6 py-4 font-medium transition-all duration-200 ${
                    activeTab === tab.id
                      ? "bg-blue-50 text-[#01366E] border-b-2 border-[#01366E]"
                      : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="p-8">
              {/* Overview Tab */}
              {activeTab === "overview" && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-4">
                      {t("roomdetails.aboutThisRoom", "About This Room")}
                    </h2>
                    <p className="text-gray-600 leading-relaxed text-lg">
                      {roomDesc}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-lg text-center">
                      <Users className="w-8 h-8 text-[#01366E] mx-auto mb-2" />
                      <div className="font-semibold text-gray-900 text-sm md:text-base">
                        {roomOccupancy}
                      </div>
                      <div className="text-xs text-gray-600">{t("roomdetails.occupancyLabel", "Occupancy")}</div>
                    </div>
                    <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-lg text-center">
                      <MapPin className="w-8 h-8 text-green-600 mx-auto mb-2" />
                      <div className="font-semibold text-gray-900">
                        {room.size}
                      </div>
                      <div className="text-xs text-gray-600">{t("roomdetails.roomArea", "Room Area")}</div>
                    </div>
                    <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg text-center">
                      <Bed className="w-8 h-8 text-[#FB6C01] mx-auto mb-2" />
                      <div className="font-semibold text-gray-900 text-sm">
                        {roomBeds}
                      </div>
                      <div className="text-xs text-gray-600">{t("roomdetails.bedSetup", "Bed Setup")}</div>
                    </div>
                    <div className="bg-gradient-to-br from-amber-50 to-amber-100 p-4 rounded-lg text-center">
                      <Star className="w-8 h-8 text-[#FB6C01] mx-auto mb-2" />
                      <div className="font-bold text-gray-900 text-sm sm:text-base">
                        ${room.price} USD
                      </div>
                      <div className="text-xs font-semibold text-amber-700 mt-0.5">
                        ~{formatNpr(room.price)}
                      </div>
                      <div className="text-[11px] text-gray-500">Per Night</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Amenities Tab */}
              {activeTab === "amenities" && (
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">
                    Room Amenities
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {room.amenities.map((amenity, idx) => (
                      <div
                        key={idx}
                        className="group flex items-center gap-4 p-4 bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg hover:from-amber-50 hover:to-amber-100 transition-all duration-300 cursor-pointer transform hover:scale-105"
                      >
                        <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center flex-shrink-0 shadow-sm group-hover:shadow-md transition-all duration-300">
                          <div className="text-amber-600 group-hover:text-amber-700">
                            {getAmenityIcon(amenity)}
                          </div>
                        </div>
                        <span className="text-gray-700 font-medium group-hover:text-gray-900 transition-colors duration-300">
                          {amenity}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Features Tab */}
              {activeTab === "features" && (
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">
                    Special Features
                  </h2>
                  {room.features && room.features.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {room.features.map((feature, idx) => (
                        <div
                          key={idx}
                          className="group flex items-start gap-4 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg hover:from-blue-100 hover:to-indigo-100 transition-all duration-300"
                        >
                          <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 group-hover:bg-blue-600 transition-colors duration-300">
                            <svg
                              className="w-4 h-4 text-white"
                              fill="currentColor"
                              viewBox="0 0 20 20"
                            >
                              <path
                                fillRule="evenodd"
                                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                              />
                            </svg>
                          </div>
                          <span className="text-gray-700 group-hover:text-gray-900 font-medium transition-colors duration-300">
                            {feature}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Calendar className="w-8 h-8 text-gray-400" />
                      </div>
                      <p className="text-gray-500 italic text-lg">
                        No special features listed for this room.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Check In & Check Out Times */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="bg-gradient-to-r from-amber-50 to-orange-50 px-8 py-6 border-b border-gray-200">
              <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                <Calendar className="w-6 h-6 text-amber-600" />
                {t("roomdetails.checkin.heading")}
              </h2>
            </div>

            <div className="p-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Check-In Card */}
                <div className="group bg-gradient-to-br from-green-50 to-emerald-50 p-6 rounded-xl hover:from-green-100 hover:to-emerald-100 transition-all duration-300 border border-green-100">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center group-hover:bg-green-600 transition-colors duration-300">
                      <svg
                        className="w-6 h-6 text-white"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1"
                        />
                      </svg>
                    </div>
                    <div>
                      <h4 className="text-lg font-bold text-gray-900 group-hover:text-green-800 transition-colors duration-300">
                        {t("roomdetails.checkin.checkin")}
                      </h4>
                      <p className="text-sm text-gray-600">
                        {t("roomdetails.checkin.checkindes")}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-sm">
                      <svg
                        className="w-4 h-4 text-green-600"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.414-1.415L11 9.586V6z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </div>
                    <span className="text-2xl font-bold text-green-700">
                      Flexible
                    </span>
                  </div>

                  <p className="text-sm text-gray-600 leading-relaxed">
                    {t("roomdetails.checkin.checkindes2")}
                  </p>
                </div>

                {/* Check-Out Card */}
                <div className="group bg-gradient-to-br from-red-50 to-rose-50 p-6 rounded-xl hover:from-red-100 hover:to-rose-100 transition-all duration-300 border border-red-100">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 bg-red-500 rounded-full flex items-center justify-center group-hover:bg-red-600 transition-colors duration-300">
                      <svg
                        className="w-6 h-6 text-white"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                        />
                      </svg>
                    </div>
                    <div>
                      <h4 className="text-lg font-bold text-gray-900 group-hover:text-red-800 transition-colors duration-300">
                        {t("roomdetails.checkin.checkout")}
                      </h4>
                      <p className="text-sm text-gray-600">
                        {t("roomdetails.checkin.checkoutdes")}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-sm">
                      <svg
                        className="w-4 h-4 text-red-600"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.414-1.415L11 9.586V6z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </div>
                    <span className="text-2xl font-bold text-red-700">
                      12:00 Noon
                    </span>
                  </div>

                  <p className="text-sm text-gray-600 leading-relaxed">
                    {t("roomdetails.checkin.checkoutdes2")}
                  </p>
                </div>
              </div>

              {/* Additional Information */}
              <div className="mt-8 p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-100">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <svg
                      className="w-5 h-5 text-white"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                  <div>
                    <h5 className="font-semibold text-gray-900 mb-2">
                      {t("roomdetails.info.heading")}
                    </h5>
                    <ul className="text-sm text-gray-600 space-y-1">
                      <li>• {t("roomdetails.info.points.1")}</li>
                      <li>• {t("roomdetails.info.points.2")}</li>
                      <li>• {t("roomdetails.info.points.3")}</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Call to Action Section */}
          <div className="bg-gradient-to-r from-amber-500 to-amber-600 rounded-2xl p-8 text-white text-center">
            <h2 className="text-2xl font-bold mb-4">
              {t("roomdetails.cta.heading")}
            </h2>
            <p className="text-amber-100 mb-6 max-w-2xl mx-auto">
              {t("roomdetails.cta.sub")}
            </p>
            <button
              onClick={handleBookRoom}
              className="bg-white text-amber-600 hover:bg-gray-100 font-bold py-4 px-8 rounded-xl transition-all duration-300 transform hover:scale-105 inline-flex items-center gap-3"
            >
              <CreditCard className="w-5 h-5" />
              {t("roomdetails.buttons.book")}
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>

          {/* Internal Navigation Links: Rooms, Contact, Blog */}
          <div className="mt-8 p-6 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs sm:text-sm">
            <Link
              to="/rooms"
              className="text-[#01366E] hover:text-[#FB6C01] font-bold flex items-center gap-1.5 transition-colors"
            >
              <span>← View All Rooms &amp; Suites</span>
            </Link>
            <div className="flex flex-wrap items-center gap-4 sm:gap-6">
              <Link
                to="/contact"
                className="text-slate-600 hover:text-[#FB6C01] font-medium transition-colors"
              >
                Questions? Contact Front Desk &rarr;
              </Link>
              <Link
                to="/blog"
                className="text-slate-600 hover:text-[#FB6C01] font-medium transition-colors"
              >
                Kathmandu Travel Guide &rarr;
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
