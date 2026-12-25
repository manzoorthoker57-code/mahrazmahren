import { jsonError, jsonSuccess, withApiAuth } from "@backend/lib/api-auth";
import { getProfileDetailPageData } from "@backend/services/discovery-data";

export const GET = withApiAuth<{ params: Promise<{ id: string }> }>(
  async (_req, { params }) => {
    const { id } = await params;
    const data = await getProfileDetailPageData(id);

    if (!data) {
      return jsonError("Matrimonial profile not found.", 404);
    }

    return jsonSuccess(data);
  }
);
