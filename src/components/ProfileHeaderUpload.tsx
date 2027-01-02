import React, { useEffect, useRef, useState } from "react";
import { Camera01Icon, Delete02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { toast } from "sonner";

import { API } from "../configs";
import { useAuth } from "../context/AuthContext";
import { useProfile } from "../context/ProfileContext";
import { cn } from "../lib/utils";
import { compressProfileHeaderImage } from "../utils/image";

interface ProfileHeaderUploadProps {
  currentHeader?: string | null;
  className?: string;
  compact?: boolean;
  autoUpload?: boolean;
  allowRemove?: boolean;
  onSelectHeader?: (base64: string | null) => void;
}

const ProfileHeaderUpload: React.FC<ProfileHeaderUploadProps> = ({
  currentHeader = null,
  className,
  compact = false,
  autoUpload = true,
  allowRemove = true,
  onSelectHeader,
}) => {
  const { token } = useAuth();
  const { refreshProfile } = useProfile();
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(currentHeader ?? null);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    setPreview(currentHeader ?? null);
  }, [currentHeader]);

  const persistHeader = async (
    nextHeader: string | null,
    previousHeader: string | null,
  ) => {
    const response = await fetch(API.BE.ME, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-auth-token": token || "",
      },
      body: JSON.stringify({ profileHeader: nextHeader }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      setPreview(previousHeader);
      throw new Error(err.message || "Upload failed");
    }

    await refreshProfile();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const previousHeader = preview;
    setIsBusy(true);
    try {
      const base64 = await compressProfileHeaderImage(file);
      setPreview(base64);

      if (autoUpload) {
        await persistHeader(base64, previousHeader);
        toast.success("Profile header updated!");
      } else {
        onSelectHeader?.(base64);
      }
    } catch (err) {
      setPreview(previousHeader);
      toast.error("Failed to update header", {
        description:
          err instanceof Error ? err.message : "Something went wrong.",
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleRemove = async () => {
    if (isBusy || !preview) return;

    const previousHeader = preview;
    setPreview(null);

    if (!autoUpload) {
      onSelectHeader?.(null);
      return;
    }

    setIsBusy(true);
    try {
      await persistHeader(null, previousHeader);
      toast.success("Profile header removed.");
    } catch (err) {
      setPreview(previousHeader);
      toast.error("Failed to remove header", {
        description:
          err instanceof Error ? err.message : "Something went wrong.",
      });
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden bg-muted/40",
        compact ? "h-28 rounded-2xl" : "aspect-[3/1] min-h-[120px] max-h-56",
        className,
      )}
    >
      {preview ? (
        <img
          src={preview}
          alt="Profile header"
          className="h-full w-full object-cover"
        />
      ) : (
        <div
          aria-hidden="true"
          className="h-full w-full bg-[radial-gradient(circle_at_top_left,_hsl(var(--primary)/0.22),_transparent_58%),radial-gradient(circle_at_bottom_right,_hsl(var(--accent)/0.45),_transparent_65%)]"
        />
      )}

      <div className="absolute right-3 top-3 z-10 flex items-center gap-2">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={isBusy}
          aria-label={preview ? "Change header" : "Add header"}
          title="Recommended 3:1 wide image (1500×500)"
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border/60 bg-background/80 px-3 text-xs font-medium text-foreground shadow-sm backdrop-blur-md transition-colors hover:bg-background disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isBusy ? (
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-foreground border-t-transparent" />
          ) : (
            <HugeiconsIcon icon={Camera01Icon} size={14} strokeWidth={2} />
          )}
          <span className="hidden sm:inline">
            {preview ? "Change header" : "Add header"}
          </span>
        </button>

        {allowRemove && preview && (
          <button
            type="button"
            onClick={handleRemove}
            disabled={isBusy}
            aria-label="Remove header"
            title="Remove header"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border/60 bg-background/80 text-foreground shadow-sm backdrop-blur-md transition-colors hover:bg-destructive hover:text-destructive-foreground disabled:cursor-not-allowed disabled:opacity-60"
          >
            <HugeiconsIcon icon={Delete02Icon} size={14} strokeWidth={2} />
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleFileChange}
        disabled={isBusy}
      />
    </div>
  );
};

export default ProfileHeaderUpload;
