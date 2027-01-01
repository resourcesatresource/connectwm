import React, { useEffect, useState } from "react";
import { LockPasswordIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { toast } from "sonner";

import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "./ui/drawer";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";
import { Button } from "./ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "./ui/field";
import { PasswordInput } from "./PasswordInput";
import { API } from "../configs";
import { useAuth } from "../context/AuthContext";
import {
  validateConfirmPassword,
  validateNewPassword,
  validateRequiredTrimmed,
} from "../utils/validation";

interface ChangePasswordDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

type ChangePasswordValues = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

type ChangePasswordErrors = Partial<Record<keyof ChangePasswordValues, string>>;

const initialValues: ChangePasswordValues = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

const ChangePasswordDrawer: React.FC<ChangePasswordDrawerProps> = ({
  isOpen,
  onClose,
}) => {
  const { token, logout } = useAuth();
  const [values, setValues] = useState<ChangePasswordValues>(initialValues);
  const [errors, setErrors] = useState<ChangePasswordErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setValues(initialValues);
      setErrors({});
      setFormError(null);
    }
  }, [isOpen]);

  const handleChange =
    (field: keyof ChangePasswordValues) =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const nextValue = e.target.value;
      setValues((prev) => ({ ...prev, [field]: nextValue }));
      setErrors((prev) => ({ ...prev, [field]: undefined }));
      setFormError(null);
    };

  const validateForm = () => {
    const nextErrors: ChangePasswordErrors = {};

    const currentPasswordError = validateRequiredTrimmed(
      values.currentPassword,
      "Current password is required."
    );
    if (currentPasswordError) {
      nextErrors.currentPassword = currentPasswordError;
    }

    const newPasswordError = validateNewPassword(
      values.newPassword,
      values.currentPassword
    );
    if (newPasswordError) {
      nextErrors.newPassword = newPasswordError;
    }

    const confirmPasswordError = validateConfirmPassword(
      values.newPassword,
      values.confirmPassword
    );
    if (confirmPasswordError) {
      nextErrors.confirmPassword = confirmPasswordError;
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    setFormError(null);

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(API.BE.CHANGE_PASSWORD, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-auth-token": token,
        },
        body: JSON.stringify({
          old: values.currentPassword.trim(),
          new: values.newPassword.trim(),
        }),
      });

      const responseData = await response.json().catch(() => null);

      if (!response.ok) {
        const message =
          responseData?.message || "Failed to update password. Please try again.";

        if (responseData?.id === "invalidCurrentPassword") {
          setErrors((prev) => ({ ...prev, currentPassword: message }));
          return;
        }

        if (responseData?.id === "newPasswordMustNotBeSame") {
          setErrors((prev) => ({ ...prev, newPassword: message }));
          return;
        }

        throw new Error(message);
      }

      toast.success("Password changed successfully");
      logout();
      setValues(initialValues);
      setErrors({});
      onClose();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Something went wrong.";
      setFormError(message);
      toast.error("Error updating password", {
        description: message,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Drawer
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && !isSubmitting) {
          onClose();
        }
      }}
    >
      <DrawerContent className="mx-auto max-w-lg rounded-t-[2.5rem] border-border/70 bg-background">
        <DrawerBody className="px-6 py-4 scrollbar-none">
          <DrawerHeader className="px-0 pb-2">
            <div className="mx-auto mb-3 flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <HugeiconsIcon icon={LockPasswordIcon} size={26} strokeWidth={1.8} />
            </div>
            <DrawerTitle className="text-center text-2xl font-bold">
              Change Password
            </DrawerTitle>
            <DrawerDescription className="text-center text-base">
              Enter your current password and choose a new password.
            </DrawerDescription>
          </DrawerHeader>

          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-5 py-4"
            noValidate
          >
            <FieldGroup className="flex flex-col gap-5">
              <Field data-invalid={!!errors.currentPassword}>
                <FieldLabel
                  htmlFor="change-current-password"
                  className="text-sm font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  Current Password
                </FieldLabel>
                <PasswordInput
                  id="change-current-password"
                  name="currentPassword"
                  autoComplete="current-password"
                  value={values.currentPassword}
                  onChange={handleChange("currentPassword")}
                  placeholder="Enter current password"
                  className="h-12 rounded-2xl border-border/70 bg-muted/30 text-base focus:ring-primary/20"
                  aria-invalid={!!errors.currentPassword}
                />
                {errors.currentPassword ? (
                  <FieldError>{errors.currentPassword}</FieldError>
                ) : null}
              </Field>

              <Field data-invalid={!!errors.newPassword}>
                <FieldLabel
                  htmlFor="change-new-password"
                  className="text-sm font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  New Password
                </FieldLabel>
                <PasswordInput
                  id="change-new-password"
                  name="newPassword"
                  autoComplete="new-password"
                  value={values.newPassword}
                  onChange={handleChange("newPassword")}
                  placeholder="Minimum 8 characters"
                  className="h-12 rounded-2xl border-border/70 bg-muted/30 text-base focus:ring-primary/20"
                  aria-invalid={!!errors.newPassword}
                />
                {errors.newPassword ? (
                  <FieldError>{errors.newPassword}</FieldError>
                ) : (
                  <FieldDescription className="text-xs text-muted-foreground">
                    Must be at least 8 characters and different from your current password.
                  </FieldDescription>
                )}
              </Field>

              <Field data-invalid={!!errors.confirmPassword}>
                <FieldLabel
                  htmlFor="change-confirm-password"
                  className="text-sm font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  Confirm New Password
                </FieldLabel>
                <PasswordInput
                  id="change-confirm-password"
                  name="confirmPassword"
                  autoComplete="new-password"
                  value={values.confirmPassword}
                  onChange={handleChange("confirmPassword")}
                  placeholder="Re-enter new password"
                  className="h-12 rounded-2xl border-border/70 bg-muted/30 text-base focus:ring-primary/20"
                  aria-invalid={!!errors.confirmPassword}
                />
                {errors.confirmPassword ? (
                  <FieldError>{errors.confirmPassword}</FieldError>
                ) : null}
              </Field>
            </FieldGroup>

            {formError ? (
              <Alert variant="destructive">
                <AlertTitle>Update Failed</AlertTitle>
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            ) : null}

            <DrawerFooter className="mt-2 px-0 pb-4">
              <Button
                type="submit"
                size="lg"
                className="h-12 w-full rounded-2xl text-base font-semibold shadow-lg shadow-primary/20"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Updating password..." : "Update Password"}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="h-12 w-full rounded-2xl border-border/70 text-base font-semibold"
                disabled={isSubmitting}
                onClick={onClose}
              >
                Cancel
              </Button>
            </DrawerFooter>
          </form>
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
};

export default ChangePasswordDrawer;
