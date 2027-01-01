import React, { useEffect, useState } from "react";
import { Mail01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { toast } from "sonner";

import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "./ui/drawer";
import { EmailFlow } from "../EmailFlow";
import { useAuth } from "../context/AuthContext";

interface ChangeEmailDrawerProps {
  isOpen: boolean;
  currentEmail?: string;
  onClose: () => void;
}

const ChangeEmailDrawer: React.FC<ChangeEmailDrawerProps> = ({
  isOpen,
  currentEmail,
  onClose,
}) => {
  const { token, login } = useAuth();
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setIsBusy(false);
    }
  }, [isOpen]);

  return (
    <Drawer
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && !isBusy) {
          onClose();
        }
      }}
    >
      <DrawerContent className="mx-auto max-w-lg rounded-t-[2.5rem] border-border/70 bg-background">
        <DrawerBody className="px-6 py-4 scrollbar-none">
          <DrawerHeader className="px-0 pb-2">
            <div className="mx-auto mb-3 flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <HugeiconsIcon icon={Mail01Icon} size={26} strokeWidth={1.8} />
            </div>
            <DrawerTitle className="text-center text-2xl font-bold">
              Change Email
            </DrawerTitle>
            <DrawerDescription className="text-center text-base">
              {currentEmail ? (
                <>
                  Current email:{" "}
                  <span className="font-medium text-foreground">
                    {currentEmail}
                  </span>
                </>
              ) : (
                "Enter your new email address and verify it with a code."
              )}
            </DrawerDescription>
          </DrawerHeader>

          <div className="py-4">
            {isOpen && (
              <EmailFlow
                purpose="account"
                token={token || undefined}
                inDrawer
                cancelLabel="Cancel"
                cancel={onClose}
                onBusyChange={setIsBusy}
                done={(nextToken, nextUser) => {
                  login(nextToken, nextUser);
                  toast.success("Email address updated.");
                  onClose();
                }}
              />
            )}
          </div>
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
};

export default ChangeEmailDrawer;
