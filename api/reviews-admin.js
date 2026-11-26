import { sql } from "./_db.js";
import { verifyAdmin, parseJsonBody } from "./_auth.js";

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, PATCH, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Cookie");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  // Admin authentication guard
  const admin = verifyAdmin(req, res);
  if (!admin) return;

  // GET: List reviews for moderation
  if (req.method === "GET") {
    const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    const filterStatus = (url.searchParams.get("status") || "all").toLowerCase();
    const limit = Math.min(parseInt(url.searchParams.get("limit") || "100", 10), 200);

    try {
      let rows;
      if (filterStatus === "all") {
        rows = await sql`
          SELECT 
            id,
            rating,
            display_name as author,
            display_name,
            guest_name,
            country,
            room_type,
            stay_month,
            final_text as text,
            final_text,
            status,
            tags,
            reservation_id,
            rejection_reason,
            is_verified_stay as verified,
            is_verified_stay,
            created_at as date,
            created_at,
            moderated_at,
            moderated_by
          FROM reviews 
          ORDER BY created_at DESC 
          LIMIT ${limit}
        `;
      } else {
        rows = await sql`
          SELECT 
            id,
            rating,
            display_name as author,
            display_name,
            guest_name,
            country,
            room_type,
            stay_month,
            final_text as text,
            final_text,
            status,
            tags,
            reservation_id,
            rejection_reason,
            is_verified_stay as verified,
            is_verified_stay,
            created_at as date,
            created_at,
            moderated_at,
            moderated_by
          FROM reviews 
          WHERE status = ${filterStatus}
          ORDER BY created_at DESC 
          LIMIT ${limit}
        `;
      }

      // Summary counts
      const countsResult = await sql`
        SELECT 
          COUNT(*)::int as total,
          COUNT(*) FILTER (WHERE status = 'pending')::int as pending,
          COUNT(*) FILTER (WHERE status = 'approved')::int as approved,
          COUNT(*) FILTER (WHERE status = 'rejected')::int as rejected,
          COUNT(*) FILTER (WHERE status = 'flagged')::int as flagged
        FROM reviews
      `;

      return res.status(200).json({
        reviews: rows,
        counts: countsResult[0] || { total: 0, pending: 0, approved: 0, rejected: 0, flagged: 0 },
      });
    } catch (err) {
      console.error("GET /api/reviews-admin database error:", err);
      return res.status(500).json({ error: "Failed to fetch reviews for moderation" });
    }
  }

  // PATCH: Moderate review (approve, reject, flag, or bulk)
  if (req.method === "PATCH") {
    let body;
    try {
      body = await parseJsonBody(req);
    } catch (err) {
      return res.status(400).json({ error: "Malformed JSON payload" });
    }

    const { reviewId, reviewIds, action, rejectionReason } = body || {};

    const validActions = ["approve", "reject", "flag"];
    if (!validActions.includes(action)) {
      return res.status(400).json({ error: "Action must be 'approve', 'reject', or 'flag'" });
    }

    const newStatus = action === "approve" ? "approved" : action === "reject" ? "rejected" : "flagged";
    const adminUser = admin.username || admin.email || "Hotel Front Desk";

    try {
      // Bulk action support
      if (Array.isArray(reviewIds) && reviewIds.length > 0) {
        await sql`
          UPDATE reviews
          SET 
            status = ${newStatus},
            rejection_reason = ${newStatus === "rejected" ? rejectionReason || "Did not meet review standards" : null},
            moderated_by = ${adminUser},
            moderated_at = now(),
            updated_at = now()
          WHERE id = ANY(${reviewIds}::uuid[])
        `;
        return res.status(200).json({
          success: true,
          message: `Successfully set ${reviewIds.length} review(s) to ${newStatus}.`,
        });
      }

      // Single action support
      if (!reviewId) {
        return res.status(400).json({ error: "Field 'reviewId' is required" });
      }

      const updated = await sql`
        UPDATE reviews
        SET 
          status = ${newStatus},
          rejection_reason = ${newStatus === "rejected" ? rejectionReason || "Did not meet review standards" : null},
          moderated_by = ${adminUser},
          moderated_at = now(),
          updated_at = now()
        WHERE id = ${reviewId}::uuid
        RETURNING id, display_name, status, moderated_at
      `;

      if (updated.length === 0) {
        return res.status(404).json({ error: "Review not found" });
      }

      return res.status(200).json({
        success: true,
        message: `Review marked as ${newStatus}.`,
        review: updated[0],
      });
    } catch (err) {
      console.error("PATCH /api/reviews-admin database error:", err);
      return res.status(500).json({ error: "Failed to update review moderation status" });
    }
  }

  // DELETE: Delete review
  if (req.method === "DELETE") {
    let body;
    try {
      body = await parseJsonBody(req);
    } catch (err) {
      return res.status(400).json({ error: "Malformed JSON payload" });
    }

    const { reviewId } = body || {};
    if (!reviewId) {
      return res.status(400).json({ error: "Field 'reviewId' is required" });
    }

    try {
      const deleted = await sql`
        DELETE FROM reviews 
        WHERE id = ${reviewId}::uuid
        RETURNING id
      `;

      if (deleted.length === 0) {
        return res.status(404).json({ error: "Review not found" });
      }

      return res.status(200).json({ success: true, message: "Review deleted successfully" });
    } catch (err) {
      console.error("DELETE /api/reviews-admin error:", err);
      return res.status(500).json({ error: "Failed to delete review" });
    }
  }

  res.setHeader("Allow", "GET, PATCH, DELETE");
  return res.status(405).json({ error: "Method Not Allowed" });
}

