// import type {
//   EconomicFilterParams,
//   EconomicOverview,
// } from "../models/types";

// export class EconomicService {
//   static async getOverview(
//     filters: EconomicFilterParams = {},
//     jwtSessionToken?: string,
//   ): Promise<EconomicOverview> {
//     const params = new URLSearchParams();
//     if (filters.year) params.set("year", String(filters.year));
//     if (filters.secteur_icc && filters.secteur_icc !== "all") {
//       params.set("secteur_icc", filters.secteur_icc);
//     }
//     if (filters.  && filters.  !== "all") {
//       params.set(" ", filters. );
//     }
//     if (filters.mechanismId && filters.mechanismId !== "all") {
//       params.set("mechanismId", filters.mechanismId);
//     }

//     const query = params.toString();
//     const response = await fetch(
//       `/api/v1/economic/overview${query ? `?${query}` : ""}`,
//       {
//         headers: {
//           Accept: "application/json",
//           ...(jwtSessionToken?.trim()
//             ? {
//                 Authorization: jwtSessionToken.startsWith("Bearer ")
//                   ? jwtSessionToken.trim()
//                   : `Bearer ${jwtSessionToken.trim()}`,
//               }
//             : {}),
//         },
//       },
//     );
//     const payload = (await response.json().catch(() => null)) as
//       | { success?: boolean; data?: EconomicOverview; message?: string }
//       | null;
//     if (!response.ok) {
//       throw new Error(
//         payload?.message ||
//           `Economic overview request failed (HTTP ${response.status}).`,
//       );
//     }
//     if (!payload?.success || !payload.data) {
//       throw new Error("Economic overview API returned an invalid response.");
//     }
//     return payload.data;
//   }
// }
