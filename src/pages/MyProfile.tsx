import React from "react";
import {
  UserIcon,
  Mail01Icon,
  AtIcon,
  Calendar03Icon,
  Shield01Icon,
  Edit01Icon,
  Copy01Icon,
  CheckmarkCircle01Icon,
  LockPasswordIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import Header from "../components/layout/Header";
import { useProfile } from "../context/ProfileContext";
import { Card, CardContent, CardHeader } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Separator } from "../components/ui/separator";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../components/ui/tooltip";
import ProfileEditDrawer from "../components/ProfileEditDrawer";
import ChangeEmailDrawer from "../components/ChangeEmailDrawer";
import ChangePasswordDrawer from "../components/ChangePasswordDrawer";
import AvatarUpload from "../components/AvatarUpload";
import ProfileHeaderUpload from "../components/ProfileHeaderUpload";
import ProfileBioEditor from "../components/ProfileBioEditor";

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = React.useState(false);
  const copy = () => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <TooltipProvider delayDuration={0}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button onClick={copy} className="rounded-md p-1 transition-colors hover:bg-muted hover:text-foreground">
            <HugeiconsIcon icon={copied ? CheckmarkCircle01Icon : Copy01Icon} size={14} strokeWidth={1.8} className={copied ? "text-green-500" : ""} />
          </button>
        </TooltipTrigger>
        <TooltipContent>{copied ? "Copied!" : "Copy"}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

function CopyField({ label, value, icon, mono = false }: { label: string; value: string; icon: React.ComponentProps<typeof HugeiconsIcon>["icon"]; mono?: boolean }) {
  const [copied, setCopied] = React.useState(false);
  const copy = () => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        <HugeiconsIcon icon={icon} size={14} />
        {label}
      </div>
      <div className="flex items-center gap-1.5">
        <p className={`text-base font-medium text-foreground ${mono ? "font-mono text-sm" : ""}`}>{value}</p>
        <TooltipProvider delayDuration={0}>
          <Tooltip>
            <TooltipTrigger asChild>
              <button onClick={copy} className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
                <HugeiconsIcon icon={copied ? CheckmarkCircle01Icon : Copy01Icon} size={14} strokeWidth={1.8} className={copied ? "text-green-500" : ""} />
              </button>
            </TooltipTrigger>
            <TooltipContent>{copied ? "Copied!" : "Copy"}</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </div>
  );
}

const MyProfile: React.FC = () => {
  const { userProfile: user, isLoading } = useProfile();
  const [isEditOpen, setIsEditOpen] = React.useState(false);
  const [isChangeEmailOpen, setIsChangeEmailOpen] = React.useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = React.useState(false);

  if (isLoading && !user) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!user) return null;

  return (
    <main className="relative min-h-screen overflow-hidden bg-background px-4 py-6 sm:px-6 lg:px-8">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-x-0 top-0 h-80 bg-[radial-gradient(circle_at_top,_hsl(var(--primary)/0.16),_transparent_62%)]" />
      </div>

      <div className="relative mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-8">
        <Header />

        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              My Profile
            </h1>
            <p className="text-muted-foreground">
              Manage your personal information and account settings.
            </p>
          </div>

          <ProfileBioEditor userId={user._id} />

          <Card className="overflow-hidden border-border/60 bg-card/60 shadow-sm">
            <ProfileHeaderUpload currentHeader={user.profileHeader} />
            <CardHeader className="border-b border-border/40 bg-muted/20 px-6 pb-8 pt-0 sm:px-8">
              <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-end sm:gap-5">
                  <div className="relative z-10 -mt-12 sm:-mt-16">
                    <AvatarUpload
                      name={user.name}
                      currentImage={user.profileImage}
                      avatarClassName="h-24 w-24 rounded-full border-4 border-card shadow-xl sm:h-32 sm:w-32"
                      fallbackClassName="bg-primary text-3xl font-bold text-primary-foreground sm:text-4xl"
                    />
                  </div>

                  <div className="flex flex-col items-center gap-1.5 sm:items-start sm:pb-1">
                    <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                      <h2 className="text-2xl font-bold text-foreground sm:text-3xl">
                        {user.name}
                      </h2>
                      <Badge className="rounded-full bg-primary/10 text-primary hover:bg-primary/20">
                        {user.role === "superUser" ? "Super user" : user.role === "admin" ? "Admin" : user.role === "user" ? "User" : "Access not verified"}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <HugeiconsIcon icon={AtIcon} size={16} />
                      <span className="text-sm font-medium">{user.username || "no-username"}</span>
                      <CopyButton value={user.username || "no-username"} />
                    </div>
                  </div>
                </div>

                <Button
                  variant="outline"
                  className="shrink-0 rounded-2xl border-border/70 sm:mb-1"
                  onClick={() => setIsEditOpen(true)}
                >
                  <HugeiconsIcon icon={Edit01Icon} data-icon="inline-start" size={16} />
                  Edit Profile Details
                </Button>
              </div>
            </CardHeader>
            
            <CardContent className="grid gap-8 p-6 sm:p-8">
              <div className="grid gap-6 sm:grid-cols-2">
                <CopyField label="Email Address" value={user.email} icon={Mail01Icon} />
                <CopyField label="Display Name" value={user.name} icon={UserIcon} />
                <CopyField label="Account ID" value={user._id} icon={Calendar03Icon} mono />

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <HugeiconsIcon icon={Shield01Icon} size={14} />
                    Account Status
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-green-500" />
                    <p className="text-sm font-medium text-foreground">Active</p>
                  </div>
                </div>
              </div>

              <div><h3 className="font-semibold">Your access</h3><p>You can manage your own profile and links. User and administrator management is available to the super user in Movies Genres.</p></div>
              <Separator className="bg-border/40" />

              <div className="flex flex-col gap-4">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  Security & Privacy
                </h3>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-muted-foreground">
                    Update your email address by verifying a code sent to the new inbox.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-fit shrink-0 rounded-2xl border-border/70"
                    onClick={() => setIsChangeEmailOpen(true)}
                  >
                    <HugeiconsIcon
                      icon={Mail01Icon}
                      data-icon="inline-start"
                      size={16}
                    />
                    Change Email
                  </Button>
                </div>
                <Separator className="bg-border/40" />
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-muted-foreground">
                    Your account is secured with standard encryption. Update your password regularly to keep your account safe.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-fit shrink-0 rounded-2xl border-border/70"
                    onClick={() => setIsChangePasswordOpen(true)}
                  >
                    <HugeiconsIcon
                      icon={LockPasswordIcon}
                      data-icon="inline-start"
                      size={16}
                    />
                    Change Password
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <ProfileEditDrawer 
        isOpen={isEditOpen} 
        onClose={() => setIsEditOpen(false)} 
      />

      <ChangeEmailDrawer
        isOpen={isChangeEmailOpen}
        currentEmail={user.email}
        onClose={() => setIsChangeEmailOpen(false)}
      />

      <ChangePasswordDrawer
        isOpen={isChangePasswordOpen}
        onClose={() => setIsChangePasswordOpen(false)}
      />
    </main>
  );
};

export default MyProfile;
