import type { ReactNode } from "react";
import { Maximize2, Minus, Plus } from "lucide-react";
import { Button } from "./ui/button";
import { useUiText } from "../i18n/ui-text";

export interface OrgChartActions {
  zoomIn: () => void;
  zoomOut: () => void;
  fit: () => void;
}

/** Shared camera controls can stay mounted while the chart view fades away. */
export function OrgChartControls({ zoomIn, zoomOut, fit, children }: OrgChartActions & { children?: ReactNode }) {
  const tx = useUiText();
  return (
    <div className="org-chart-controls flex items-center gap-2" role="group" aria-label={tx("Org chart controls")}>
      <div className="design-view-toggle" role="group" aria-label={tx("Chart camera")}>
        <Button variant="ghost" size="icon-sm" className="design-toolbar-icon" aria-label={tx("Zoom out")} title={tx("Zoom out")} onClick={zoomOut}><Minus className="size-4" /></Button>
        <Button variant="ghost" size="icon-sm" className="design-toolbar-icon" aria-label={tx("Zoom in")} title={tx("Zoom in")} onClick={zoomIn}><Plus className="size-4" /></Button>
        <Button variant="ghost" size="icon-sm" className="design-toolbar-icon" aria-label={tx("Fit chart to screen")} title={tx("Fit chart to screen")} onClick={fit}><Maximize2 className="size-4" /></Button>
      </div>
      {children}
    </div>
  );
}
