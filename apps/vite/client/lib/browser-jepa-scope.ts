// Activation policy for the existing browser metadata JEPA. Opening the planning
// overlay may check an already enabled, usable local checkpoint. It must not
// trigger fresh training or allow learned recommendations on passive pages.
export function browserJepaScope(pathname: string, recommendationOpen: boolean, checkpointEligible: boolean) {
  const route = pathname.replace(/\/+$/, "") || "/";
  const dedicated = route === "/inspiration" || route === "/compass-tools" || route === "/dashboard/intelligence";
  const explicitlyExploring = recommendationOpen && !route.startsWith("/dashboard") && checkpointEligible;
  return {
    checkRuntime: dedicated || explicitlyExploring,
    allowAutomaticTraining: dedicated,
    useLearned: checkpointEligible && (dedicated || explicitlyExploring),
  };
}
