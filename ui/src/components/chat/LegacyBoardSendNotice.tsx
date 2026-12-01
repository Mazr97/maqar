import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useUiText } from "../../i18n/ui-text";

export function LegacyBoardSendNotice({ onDiscard }: { onDiscard: () => void }) {
  const tx = useUiText();
  return <AlertDialog>
    <AlertDialogTrigger asChild>
      <Button size="sm" variant="outline">{tx("Discard saved delivery record")}</Button>
    </AlertDialogTrigger>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{tx("Discard saved delivery record?")}</AlertDialogTitle>
        <AlertDialogDescription>
          First check Activity. Discarding this browser record does not cancel an update
          that was already accepted. It lets you start a new update.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>{tx("Keep record")}</AlertDialogCancel>
        <AlertDialogAction onClick={onDiscard}>{tx("Discard record")}</AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>;
}
