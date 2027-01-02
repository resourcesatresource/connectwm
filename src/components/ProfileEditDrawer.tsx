import React, { useState, useEffect } from "react";
import { Edit01Icon, AtIcon } from "@hugeicons/core-free-icons";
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
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "./ui/field";
import { useAuth } from "../context/AuthContext";
import { useProfile } from "../context/ProfileContext";
import { API } from "../configs";
import {
  validateProfileName,
  validateUsername,
} from "../utils/validation";
import AvatarUpload from "./AvatarUpload";
import ProfileHeaderUpload from "./ProfileHeaderUpload";

interface ProfileEditDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

type ProfileValues = {
  name: string;
  username: string;
};

type ProfileErrors = Partial<Record<keyof ProfileValues, string>>;

const ProfileEditDrawer: React.FC<ProfileEditDrawerProps> = ({ isOpen, onClose }) => {
  const { token } = useAuth();
  const { userProfile, refreshProfile } = useProfile();
  const [name, setName] = useState(userProfile?.name || "");
  const [username, setUsername] = useState(userProfile?.username || "");
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const profileName = userProfile?.name;
  const profileUsername = userProfile?.username || "";

  useEffect(() => {
    if (isOpen && profileName !== undefined) {
      setName(profileName);
      setUsername(profileUsername);
      setErrors({});
    }
  }, [isOpen, profileName, profileUsername]);

  const validateForm = () => {
    const nextErrors: ProfileErrors = {};

    const nameError = validateProfileName(name);
    if (nameError) {
      nextErrors.name = nameError;
    }

    const usernameError = validateUsername(username);
    if (usernameError) {
      nextErrors.username = usernameError;
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setName(e.target.value);
    if (errors.name) {
      setErrors((prev) => ({ ...prev, name: undefined }));
    }
  };

  const handleUsernameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUsername(e.target.value);
    if (errors.username) {
      setErrors((prev) => ({ ...prev, username: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    if (!validateForm()) {
      return;
    }

    const trimmedName = name.trim();
    const trimmedUsername = username.trim();

    setIsSubmitting(true);
    try {
      const response = await fetch(`${API.BE.USERS}/me`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-auth-token": token,
        },
        body: JSON.stringify({
          name: trimmedName,
          username: trimmedUsername,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));

        if (
          errorData.message &&
          errorData.message.toLowerCase().includes("username")
        ) {
          setErrors({ username: errorData.message });
          return;
        }

        throw new Error(errorData.message || "Failed to update profile.");
      }

      await refreshProfile();
      toast.success("Profile updated successfully");
      onClose();
    } catch (err) {
      toast.error("Error updating profile", {
        description: err instanceof Error ? err.message : "Something went wrong.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Drawer open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DrawerContent className="mx-auto max-w-lg rounded-t-[2.5rem] border-border/70 bg-background">
        <DrawerBody className="px-6 py-4 scrollbar-none">
          <DrawerHeader className="px-0 pb-2">
            <div className="mb-4 flex flex-col items-center">
              <ProfileHeaderUpload
                compact
                currentHeader={userProfile?.profileHeader}
              />
              <div className="relative z-10 -mt-10">
                <AvatarUpload
                  name={userProfile?.name || ""}
                  currentImage={userProfile?.profileImage}
                  avatarClassName="h-20 w-20 rounded-full border-4 border-background shadow-xl"
                  fallbackClassName="bg-primary text-2xl font-bold text-primary-foreground"
                />
              </div>
            </div>
            <DrawerTitle className="text-center text-2xl font-bold">
              Edit Profile
            </DrawerTitle>
            <DrawerDescription className="text-center text-base">
              Update your display name and choose a unique username.
            </DrawerDescription>
          </DrawerHeader>

          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-6 py-4"
            noValidate
          >
            <FieldGroup className="flex flex-col gap-6">
              <Field data-invalid={!!errors.name}>
                <FieldLabel
                  htmlFor="profile-edit-name"
                  className="text-sm font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  Display Name
                </FieldLabel>
                <div className="relative mt-2">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground/60">
                    <HugeiconsIcon icon={Edit01Icon} size={18} strokeWidth={2} />
                  </div>
                  <Input
                    id="profile-edit-name"
                    value={name}
                    onChange={handleNameChange}
                    onBlur={() =>
                      setErrors((prev) => ({
                        ...prev,
                        name: validateProfileName(name),
                      }))
                    }
                    placeholder="Enter your name"
                    className="h-12 rounded-2xl border-border/70 bg-muted/30 pl-11 text-base focus:ring-primary/20"
                    aria-invalid={!!errors.name}
                  />
                </div>
                {errors.name && <FieldError>{errors.name}</FieldError>}
              </Field>

              <Field data-invalid={!!errors.username}>
                <FieldLabel
                  htmlFor="profile-edit-username"
                  className="text-sm font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  Username
                </FieldLabel>
                <div className="relative mt-2">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground/60">
                    <HugeiconsIcon icon={AtIcon} size={18} strokeWidth={2} />
                  </div>
                  <Input
                    id="profile-edit-username"
                    value={username}
                    onChange={handleUsernameChange}
                    onBlur={() =>
                      setErrors((prev) => ({
                        ...prev,
                        username: validateUsername(username),
                      }))
                    }
                    placeholder="Choose a username"
                    className="h-12 rounded-2xl border-border/70 bg-muted/30 pl-11 text-base focus:ring-primary/20"
                    aria-invalid={!!errors.username}
                  />
                </div>
                {errors.username ? (
                  <FieldError>{errors.username}</FieldError>
                ) : (
                  <FieldDescription className="mt-2 text-xs text-muted-foreground">
                    This is your unique handle (e.g., @{username.trim() || "username"}). Your public profile link uses this username.
                  </FieldDescription>
                )}
              </Field>
            </FieldGroup>

            <DrawerFooter className="mt-4 px-0 pb-4">
              <Button
                type="submit"
                size="lg"
                className="h-12 w-full rounded-2xl text-base font-semibold shadow-lg shadow-primary/20"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Saving changes..." : "Save Profile Changes"}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="h-12 w-full rounded-2xl border-border/70 text-base font-semibold"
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

export default ProfileEditDrawer;
