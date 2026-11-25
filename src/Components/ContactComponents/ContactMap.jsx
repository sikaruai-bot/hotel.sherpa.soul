import React from "react";
import { MapPin, Phone, Mail } from "lucide-react";
import { useTranslation } from "react-i18next";
import { trackPhoneCallClick, trackEmailClick } from "../Analytics/pixelEvents";

export default function HomeLocation() {
  const { t } = useTranslation();
  const [loadMap, setLoadMap] = React.useState(false);
  const mapRef = React.useRef(null);

  React.useEffect(() => {
    if (!mapRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setLoadMap(true);
          observer.disconnect();
        }
      },
      { rootMargin: "300px" }
    );
    observer.observe(mapRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="font-sans text-gray-800">
      <section className="py-16 px-6 md:px-20 grid md:grid-cols-2 gap-12 items-center">
        {/* Text Content */}
        <div>
          <h2 className="text-3xl md:text-4xl font-bold text-[#01366E] mb-6">
            {t("contactMap.title", t("contactMap.en.title", "Hotel Sherpa Soul – Thamel, Kathmandu"))}
          </h2>

          <p className="text-base md:text-lg leading-relaxed mb-4">
            {t(
              "contactMap.description",
              t(
                "contactMap.en.description",
                "We are located in Thamel, the bustling heart of Kathmandu — just steps away from cultural landmarks, restaurants, shops, and local experiences."
              )
            )}
          </p>

          <ul className="space-y-4 mt-6">
            <li className="flex items-center gap-3">
              <MapPin className="text-[#FB6C01]" />
              <span>
                {t("contactMap.address", t("contactMap.en.address", "Thamel Bhagawati Marg 26, Kathmandu, Nepal"))}
              </span>
            </li>
            <li className="flex items-center gap-3">
              <Phone className="text-[#FB6C01]" />
              <a href="tel:+9779851068219" onClick={() => trackPhoneCallClick("contact_map", { phone_number: "+9779851068219" })} className="hover:underline hover:text-[#FB6C01] transition-colors">+977 9851068219</a>
            </li>
            <li className="flex items-center gap-3">
              <Mail className="text-[#FB6C01]" />
              <a href="mailto:info@hotelsherpasoul.com" onClick={() => trackEmailClick("contact_map", { email: "info@hotelsherpasoul.com" })} className="hover:underline hover:text-[#FB6C01] transition-colors">{t("contactMap.email", t("contactMap.en.email", "info@hotelsherpasoul.com"))}</a>
            </li>
          </ul>
        </div>

        {/* Google Maps Embed */}
        <div ref={mapRef} className="w-full h-[400px] rounded-xl overflow-hidden shadow-lg bg-slate-100 flex items-center justify-center">
          {loadMap ? (
            <iframe
              title={t("contactMap.mapTitle", t("contactMap.en.mapTitle", "Hotel Sherpa Soul Location"))}
              src="https://www.google.com/maps/embed?pb=!1m14!1m12!1m3!1d443.03720922606624!2d85.31072286234645!3d27.716194896169135!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!5e0!3m2!1sen!2snp!4v1756790839653!5m2!1sen!2snp"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              allowFullScreen=""
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            ></iframe>
          ) : (
            <div className="flex flex-col items-center gap-2 text-slate-400">
              <MapPin className="w-8 h-8 animate-bounce text-[#FB6C01]" />
              <span className="text-sm font-medium">Loading Map...</span>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
