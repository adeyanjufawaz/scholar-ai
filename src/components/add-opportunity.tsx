"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Plus, X } from "lucide-react";
import { useEffect, useState } from "react";
import { OpportunityForm } from "@/components/opportunity-form";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function AddOpportunity() {
  const [open, setOpen] = useState(false);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!added) return;
    const timer = setTimeout(() => setAdded(false), 5000);
    return () => clearTimeout(timer);
  }, [added]);

  return (
    <>
      <p role="status" className="fixed bottom-6 left-1/2 z-40 -translate-x-1/2 rounded-lg bg-foreground px-4 py-3 text-sm font-medium text-background shadow-lg empty:sr-only">
        {added ? "Opportunity added." : ""}
      </p>
      <Dialog.Root
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (next) setAdded(false);
        }}
      >
        <Dialog.Trigger
          className={cn(
            buttonVariants(),
            "bg-marigold text-marigold-foreground hover:bg-marigold/85 focus-visible:ring-band-foreground max-sm:size-11 max-sm:px-0",
          )}
        >
          <Plus aria-hidden />
          <span className="max-sm:sr-only">Add an opportunity</span>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-20 bg-black/50 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none" />
          <Dialog.Popup className="fixed inset-x-0 bottom-0 z-30 max-h-[92dvh] overflow-y-auto rounded-t-2xl bg-popover p-5 text-popover-foreground shadow-xl outline-none transition duration-150 data-ending-style:translate-y-2 data-ending-style:opacity-0 data-starting-style:translate-y-2 data-starting-style:opacity-0 motion-reduce:transition-none sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:w-[min(40rem,calc(100vw-2rem))] sm:-translate-1/2 sm:rounded-2xl sm:p-6">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <Dialog.Title className="text-lg font-semibold">New opportunity</Dialog.Title>
                <Dialog.Description className="text-sm text-muted-foreground">
                  Leave anything you have not confirmed blank.
                </Dialog.Description>
              </div>
              <Dialog.Close
                aria-label="Close"
                className={buttonVariants({ variant: "ghost", size: "icon" })}
              >
                <X aria-hidden />
              </Dialog.Close>
            </div>
            <OpportunityForm
              onAdded={() => {
                setAdded(true);
                setOpen(false);
              }}
            />
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
