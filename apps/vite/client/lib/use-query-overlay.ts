import { useLocation, useNavigate } from "react-router-dom";
import { queryOverlayNavigation, type QueryOverlayOptions } from "./query-overlay-navigation";

/** URL-backed selection without duplicate opens or close → Back → reopen loops. */
export function useQueryOverlay(parameter: string) {
  const location = useLocation();
  const navigate = useNavigate();
  const selected = new URLSearchParams(location.search).get(parameter) || null;
  const select = (value: string | null, options?: QueryOverlayOptions) => {
    const action = queryOverlayNavigation(location, parameter, value, window.history.state?.idx, options);
    if (action.kind === "back") navigate(-1);
    else if (action.kind === "navigate") navigate(action.to, { replace: action.replace, state: action.state, preventScrollReset: true });
  };
  return [selected, select] as const;
}
