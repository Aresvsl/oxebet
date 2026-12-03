/**
 * OXEBET Advanced Settlement Rules (#4, #5, #6, #8 from ROADMAP_500)
 */

export function evaluateEarlyPayout(params: {
  sportSlug: string;
  homeScore: number;
  awayScore: number;
  backedSide: "home" | "away";
}): { triggered: boolean; reason?: string } {
  const lead =
    params.backedSide === "home"
      ? params.homeScore - params.awayScore
      : params.awayScore - params.homeScore;

  if (params.sportSlug === "futebol" && lead >= 2) {
    return { triggered: true, reason: "Pagamento Antecipado: 2+ gols de vantagem" };
  }
  if (params.sportSlug === "basquete" && lead >= 20) {
    return { triggered: true, reason: "Pagamento Antecipado: 20+ pontos de vantagem" };
  }
  if ((params.sportSlug === "volei" || params.sportSlug === "tenis") && lead >= 2) {
    return { triggered: true, reason: "Pagamento Antecipado: 2+ sets de vantagem" };
  }
  return { triggered: false };
}

export function evaluateBoreDrawRefund(params: {
  sportSlug: string;
  marketKey: string;
  homeScore: number;
  awayScore: number;
  status: string;
}): boolean {
  return (
    params.sportSlug === "futebol" &&
    params.status === "finished" &&
    params.homeScore === 0 &&
    params.awayScore === 0 &&
    ["correct_score", "ht_ft", "first_goalscorer"].includes(params.marketKey)
  );
}
