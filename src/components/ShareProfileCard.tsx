import React from "react";
import { CopyIcon, Share01Icon, Link01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { toast } from "sonner";

import { profilePath } from "../utils/profileUrl";
import { buildProfileSharePayload, normalizeShareText } from "../utils/shareMeta";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Button } from "./ui/button";
import { Card, CardContent } from "./ui/card";

interface ShareProfileCardProps {
  customerId: string;
  username?: string;
  name?: string;
  bio?: string;
  profileImage?: string;
}

const ShareProfileCard: React.FC<ShareProfileCardProps> = ({
  customerId,
  username,
  name,
  bio,
  profileImage,
}) => {
  const profileUrl = `${window.location.origin}${profilePath(customerId, username)}`;
  const displayName = normalizeShareText(name) || "Your Public Profile";
  const cleanBio = normalizeShareText(bio);

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(profileUrl);
      toast.success("Link copied to clipboard!", {
        description: "You can now share it with anyone.",
      });
    } catch (err) {
      toast.error("Failed to copy link");
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share(
          buildProfileSharePayload({
            name: displayName,
            bio: cleanBio,
            url: profileUrl,
          }),
        );
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          toast.error("Sharing failed");
        }
      }
    } else {
      copyToClipboard();
    }
  };

  return (
    <Card className="overflow-hidden border-primary/20 bg-primary/5 shadow-sm">
      <CardContent className="flex flex-col gap-4 p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4 overflow-hidden">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <HugeiconsIcon icon={Link01Icon} size={22} strokeWidth={1.8} />
            </div>
            <div className="flex flex-col gap-0.5 overflow-hidden">
              <h3 className="text-sm font-semibold text-foreground uppercase tracking-wider">
                Your Public Profile
              </h3>
              <p className="truncate text-sm font-medium text-muted-foreground">
                {profileUrl.replace(/^https?:\/\//, "")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="flex-1 rounded-xl border-border/70 hover:bg-primary/5 sm:flex-none"
              onClick={copyToClipboard}
            >
              <HugeiconsIcon
                icon={CopyIcon}
                data-icon="inline-start"
                size={16}
                strokeWidth={1.8}
              />
              Copy
            </Button>
            <Button
              className="flex-1 rounded-xl shadow-lg shadow-primary/20 sm:flex-none"
              onClick={handleShare}
            >
              <HugeiconsIcon
                icon={Share01Icon}
                data-icon="inline-start"
                size={16}
                strokeWidth={1.8}
              />
              Share Link
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-border/60 bg-background/70 p-3">
          <Avatar className="h-11 w-11 shrink-0 rounded-xl border border-border/50">
            <AvatarImage src={profileImage} alt={displayName} className="object-cover" />
            <AvatarFallback className="rounded-xl bg-primary/15 text-sm font-semibold text-primary">
              {displayName.slice(0, 1).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground">
              {displayName}
            </p>
            <p className="line-clamp-2 text-xs text-muted-foreground">
              {cleanBio || "Add a public bio in My Profile to personalize how your link previews on WhatsApp."}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default ShareProfileCard;
