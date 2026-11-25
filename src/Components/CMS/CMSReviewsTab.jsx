import React, { useState, useEffect } from "react";
import {
  Star,
  ShieldCheck,
  Check,
  X,
  Flag,
  Trash2,
  Sparkles,
  AlertCircle,
  RefreshCw,
  Search,
  Filter,
  CheckCheck,
  MessageSquare,
  Globe,
  Calendar,
  Bed,
} from "lucide-react";
import api from "../Utils/api";

export default function CMSReviewsTab() {
  const [reviews, setReviews] = useState([]);
  const [counts, setCounts] = useState({ total: 0, pending: 0, approved: 0, rejected: 0, flagged: 0 });
  const [filterStatus, setFilterStatus] = useState("pending");
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");

  // Bulk selection
  const [selectedIds, setSelectedIds] = useState([]);

  // Reject modal state
  const [rejectModalReview, setRejectModalReview] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");

  const loadReviews = async () => {
    setIsLoading(true);
    setActionError("");
    try {
      const res = await api.get(`/reviews-admin?status=${filterStatus}`);
      if (res.data) {
        setReviews(res.data.reviews || []);
        setCounts(res.data.counts || { total: 0, pending: 0, approved: 0, rejected: 0, flagged: 0 });
        setSelectedIds([]);
      }
    } catch (err) {
      setActionError("Failed to fetch reviews for moderation.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, [filterStatus]);

  const handleAction = async (reviewId, action, reason = null) => {
    setActionError("");
    setActionSuccess("");
    try {
      const res = await api.patch("/reviews-admin", {
        reviewId,
        action,
        rejectionReason: reason,
      });

      if (res.data?.success) {
        setActionSuccess(`Review ${action}d successfully.`);
        loadReviews();
      }
    } catch (err) {
      setActionError(err.response?.data?.error || `Failed to ${action} review.`);
    }
  };

  const handleBulkAction = async (action) => {
    if (selectedIds.length === 0) return;
    if (!confirm(`Are you sure you want to ${action} ${selectedIds.length} review(s)?`)) return;

    setActionError("");
    setActionSuccess("");
    try {
      const res = await api.patch("/reviews-admin", {
        reviewIds: selectedIds,
        action,
      });

      if (res.data?.success) {
        setActionSuccess(res.data.message);
        loadReviews();
      }
    } catch (err) {
      setActionError(err.response?.data?.error || `Failed to perform bulk ${action}.`);
    }
  };

  const handleDelete = async (reviewId) => {
    if (!confirm("Are you sure you want to delete this review permanently?")) return;
    setActionError("");
    setActionSuccess("");
    try {
      const res = await api.delete("/reviews-admin", {
        body: JSON.stringify({ reviewId }),
      });
      if (res.data?.success) {
        setActionSuccess("Review deleted.");
        loadReviews();
      }
    } catch (err) {
      setActionError("Failed to delete review.");
    }
  };

  const filteredList = reviews.filter((r) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (r.guest_name && r.guest_name.toLowerCase().includes(q)) ||
      (r.display_name && r.display_name.toLowerCase().includes(q)) ||
      (r.final_text && r.final_text.toLowerCase().includes(q)) ||
      (r.reservation_id && r.reservation_id.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      {/* Tab Header & Filter Pills */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/60 p-4 rounded-2xl border border-slate-800">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-amber-400" />
            Guest Review Moderation Queue
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Verified direct reviews from confirmed hotel guests. Approve genuine reviews to publish them on the live website.
          </p>
        </div>

        <button
          onClick={loadReviews}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 transition border border-slate-700 self-start sm:self-center"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Alert Notices */}
      {actionSuccess && (
        <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}
      {actionError && (
        <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: "pending", label: "Pending", count: counts.pending, color: "text-amber-400 bg-amber-500/10 border-amber-500/30" },
            { id: "approved", label: "Approved (Live)", count: counts.approved, color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/30" },
            { id: "rejected", label: "Rejected", count: counts.rejected, color: "text-rose-400 bg-rose-500/10 border-rose-500/30" },
            { id: "flagged", label: "Flagged", count: counts.flagged, color: "text-orange-400 bg-orange-500/10 border-orange-500/30" },
            { id: "all", label: "All Reviews", count: counts.total, color: "text-slate-300 bg-slate-800 border-slate-700" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterStatus(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition border flex items-center gap-2 ${
                filterStatus === tab.id
                  ? `${tab.color} ring-1 ring-amber-400/40`
                  : "bg-slate-900/60 text-slate-400 border-slate-800 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <span>{tab.label}</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-950/60 font-mono">
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Search Bar */}
        <div className="relative min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search reviews..."
            className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {/* Bulk Action Controls */}
      {selectedIds.length > 0 && (
        <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-center justify-between text-xs text-amber-200">
          <span>{selectedIds.length} review(s) selected</span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleBulkAction("approve")}
              className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition"
            >
              Approve All Selected
            </button>
            <button
              onClick={() => handleBulkAction("reject")}
              className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs transition"
            >
              Reject All Selected
            </button>
            <button
              onClick={() => setSelectedIds([])}
              className="text-slate-400 hover:text-white underline ml-2"
            >
              Deselect
            </button>
          </div>
        </div>
      )}

      {/* Reviews List */}
      {filteredList.length === 0 ? (
        <div className="bg-slate-900/40 rounded-2xl p-12 text-center border border-slate-800">
          <MessageSquare className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <p className="text-slate-300 text-sm font-semibold">No reviews found in this filter.</p>
          <p className="text-slate-500 text-xs mt-1">
            New guest reviews will appear here for verification and moderation before publishing.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredList.map((review) => {
            const isSelected = selectedIds.includes(review.id);
            const statusBg =
              review.status === "approved"
                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                : review.status === "rejected"
                ? "bg-rose-500/10 text-rose-400 border-rose-500/20"
                : review.status === "flagged"
                ? "bg-orange-500/10 text-orange-400 border-orange-500/20"
                : "bg-amber-500/10 text-amber-400 border-amber-500/20";

            return (
              <div
                key={review.id}
                className={`bg-slate-900/70 rounded-2xl p-5 border transition ${
                  isSelected ? "border-amber-500/60 bg-slate-900" : "border-slate-800 hover:border-slate-700"
                }`}
              >
                {/* Header Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedIds([...selectedIds, review.id]);
                        } else {
                          setSelectedIds(selectedIds.filter((id) => id !== review.id));
                        }
                      }}
                      className="rounded border-slate-700 bg-slate-950 text-amber-500 focus:ring-amber-500"
                    />

                    {/* Star Rating */}
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-4 h-4 ${
                            s <= review.rating ? "text-amber-400 fill-amber-400" : "text-slate-700"
                          }`}
                        />
                      ))}
                    </div>

                    <span className="font-bold text-white text-sm">
                      {review.display_name}
                      <span className="text-slate-500 font-normal text-xs ml-1.5">
                        (Full: {review.guest_name})
                      </span>
                    </span>

                    {review.country && (
                      <span className="text-xs text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full">
                        {review.country}
                      </span>
                    )}

                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase border ${statusBg}`}>
                      {review.status}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{new Date(review.created_at).toLocaleDateString()}</span>
                  </div>
                </div>

                {/* Stay & Room Details */}
                <div className="py-2.5 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                  <span className="flex items-center gap-1 text-slate-300 font-medium">
                    <Bed className="w-3.5 h-3.5 text-amber-400" />
                    {review.room_type || "Hotel Sherpa Soul Room"}
                  </span>
                  <span>•</span>
                  <span>Stay: {review.stay_month || "Recent Stay"}</span>
                  <span>•</span>
                  <span className="text-[11px] text-slate-500 font-mono">
                    Ref: {review.reservation_id?.slice(0, 8)}...
                  </span>
                  {review.is_verified_stay && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                      <ShieldCheck className="w-3 h-3" /> PMS Verified
                    </span>
                  )}
                </div>

                {/* Review Text */}
                <div className="my-3">
                  <p className="text-sm text-slate-100 leading-relaxed font-normal bg-slate-950/50 p-3 rounded-xl border border-slate-800/80">
                    "{review.final_text}"
                  </p>
                </div>

                {/* Tags */}
                {Array.isArray(review.tags) && review.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {review.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-800 text-slate-300 border border-slate-700"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* AI Polish Audit Trail (Diff View) */}
                {review.ai_polished && (
                  <div className="p-3 bg-amber-500/5 rounded-xl border border-amber-500/20 text-xs mb-3 space-y-2">
                    <div className="flex items-center justify-between text-amber-300 font-semibold">
                      <span className="flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" /> AI Polish Audit Trail
                      </span>
                      <span className="text-[10px] text-slate-400">
                        Language: {review.original_language || "en"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-300">
                      <div className="p-2 rounded bg-slate-950/60 border border-slate-800 text-[11px]">
                        <span className="text-slate-500 font-semibold block mb-0.5">Guest Raw Input:</span>
                        <p className="italic text-slate-400">{review.original_text || "[Tags only]"}</p>
                      </div>
                      <div className="p-2 rounded bg-slate-950/60 border border-amber-500/30 text-[11px]">
                        <span className="text-amber-400 font-semibold block mb-0.5">AI Polished:</span>
                        <p className="text-slate-200">{review.polished_text}</p>
                        {review.english_translation && (
                          <div className="mt-1 pt-1 border-t border-slate-800 text-slate-400">
                            <span className="text-slate-500 font-semibold">English: </span>
                            {review.english_translation}
                          </div>
                        )}
                      </div>
                    </div>

                    {review.ai_audit_trail?.changes && (
                      <div className="text-[11px] text-slate-400">
                        Changes: {review.ai_audit_trail.changes}
                      </div>
                    )}
                  </div>
                )}

                {/* Moderation Controls Footer */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800/80">
                  <div className="text-[11px] text-slate-500">
                    {review.moderated_by && (
                      <span>
                        Moderated by {review.moderated_by} on{" "}
                        {new Date(review.moderated_at).toLocaleDateString()}
                      </span>
                    )}
                    {review.rejection_reason && (
                      <span className="text-rose-400 ml-2">Reason: {review.rejection_reason}</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {review.status !== "approved" && (
                      <button
                        onClick={() => handleAction(review.id, "approve")}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition shadow-sm"
                      >
                        <Check className="w-3.5 h-3.5" /> Approve & Publish
                      </button>
                    )}

                    {review.status !== "rejected" && (
                      <button
                        onClick={() => {
                          setRejectModalReview(review);
                          setRejectionReason("");
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600/80 hover:bg-rose-600 text-white font-semibold text-xs transition"
                      >
                        <X className="w-3.5 h-3.5" /> Reject
                      </button>
                    )}

                    {review.status !== "flagged" && (
                      <button
                        onClick={() => handleAction(review.id, "flag")}
                        title="Flag for attention"
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-orange-500/20 text-slate-400 hover:text-orange-400 transition"
                      >
                        <Flag className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <button
                      onClick={() => handleDelete(review.id)}
                      title="Delete review"
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Reject Modal */}
      {rejectModalReview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md w-full shadow-2xl text-white">
            <h3 className="text-base font-bold text-white mb-2 flex items-center gap-2">
              <X className="w-5 h-5 text-rose-400" /> Reject Review
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Specify a reason for rejecting the review by {rejectModalReview.display_name}. This helps maintain internal quality records.
            </p>

            <textarea
              rows={3}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Inappropriate language, spam content, or privacy violation..."
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-rose-500 mb-4"
            />

            <div className="flex justify-end gap-2 text-xs">
              <button
                onClick={() => setRejectModalReview(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium transition"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  handleAction(rejectModalReview.id, "reject", rejectionReason || "Did not meet review standards");
                  setRejectModalReview(null);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold transition"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

