// Activation policy for the existing browser metadata JEPA. Opening the planning
// overlay may check an already enabled, usable local checkpoint. It must not
// trigger fresh training or allow learned recommendations on passive pages.
export function browserJepaScope(pathname: string, recommendationOpen: boolean, checkpointEligible: boolean, editorialRequested = false, manualRuntimeRequested = false) {
  const route = pathname.replace(/\/+$/, "") || "/";
  const dedicated = route === "/inspiration" || route === "/compass-tools" || route === "/dashboard/intelligence";
  const explicitlyExploring = recommendationOpen && !route.startsWith("/dashboard") && checkpointEligible;
  const editorial = route === "/dashboard/journal" && editorialRequested && checkpointEligible;
  const manualDiagnostics = route === "/dashboard/connections" && manualRuntimeRequested;
  return {
    checkRuntime: dedicated || explicitlyExploring || editorial || manualDiagnostics,
    allowAutomaticTraining: dedicated,
    useLearned: checkpointEligible && (dedicated || explicitlyExploring || editorial),
  };
}
