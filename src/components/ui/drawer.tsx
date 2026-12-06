"use client";

import * as React from "react";
import { Drawer as DrawerPrimitive } from "vaul";

import { cn } from "../../lib/utils";

const DrawerOpenContext = React.createContext(false);

const Drawer = ({
  shouldScaleBackground = true,
  repositionInputs = false,
  open,
  defaultOpen = false,
  onOpenChange,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Root>) => {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const isOpen = open !== undefined ? open : uncontrolledOpen;

  const handleOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      if (open === undefined) {
        setUncontrolledOpen(nextOpen);
      }
      onOpenChange?.(nextOpen);
    },
    [onOpenChange, open]
  );

  return (
    <DrawerOpenContext.Provider value={isOpen}>
      <DrawerPrimitive.Root
        shouldScaleBackground={shouldScaleBackground}
        repositionInputs={repositionInputs}
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={handleOpenChange}
        {...props}
      />
    </DrawerOpenContext.Provider>
  );
};
Drawer.displayName = "Drawer";

const DrawerTrigger = DrawerPrimitive.Trigger;

const DrawerPortal = DrawerPrimitive.Portal;

const DrawerClose = DrawerPrimitive.Close;

const DrawerOverlay = React.forwardRef<
  React.ElementRef<typeof DrawerPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DrawerPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DrawerPrimitive.Overlay
    ref={ref}
    className={cn("fixed inset-0 z-50 bg-black/80 backdrop-blur-sm", className)}
    {...props}
  />
));
DrawerOverlay.displayName = DrawerPrimitive.Overlay.displayName;

function useVisualViewportSheetStyle(isOpen: boolean): React.CSSProperties {
  const [sheetStyle, setSheetStyle] = React.useState<React.CSSProperties>({});

  React.useEffect(() => {
    if (!isOpen || typeof window === "undefined") {
      setSheetStyle({});
      return;
    }

    const vv = window.visualViewport;
    if (!vv) {
      setSheetStyle({});
      return;
    }

    const updateViewportBounds = () => {
      const keyboardOffset = Math.max(
        0,
        Math.round(window.innerHeight - (vv.height + vv.offsetTop))
      );
      const availableHeight = Math.max(240, Math.floor(vv.height - 16));

      setSheetStyle((prev) => {
        const nextMaxHeight = `${availableHeight}px`;
        const nextBottom = keyboardOffset > 0 ? `${keyboardOffset}px` : undefined;
        if (prev.maxHeight === nextMaxHeight && prev.bottom === nextBottom) {
          return prev;
        }
        return {
          maxHeight: nextMaxHeight,
          ...(nextBottom ? { bottom: nextBottom } : {}),
        };
      });
    };

    updateViewportBounds();
    vv.addEventListener("resize", updateViewportBounds);
    vv.addEventListener("scroll", updateViewportBounds);
    window.addEventListener("resize", updateViewportBounds);

    return () => {
      vv.removeEventListener("resize", updateViewportBounds);
      vv.removeEventListener("scroll", updateViewportBounds);
      window.removeEventListener("resize", updateViewportBounds);
    };
  }, [isOpen]);

  return sheetStyle;
}

function isFocusableInput(target: EventTarget | null): target is HTMLElement {
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  );
}

const DrawerContent = React.forwardRef<
  React.ElementRef<typeof DrawerPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DrawerPrimitive.Content>
>(({ className, children, style, onFocusCapture, ...props }, ref) => {
  const isOpen = React.useContext(DrawerOpenContext);
  const viewportStyle = useVisualViewportSheetStyle(isOpen);
  const scrollTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (scrollTimerRef.current !== null) {
        window.clearTimeout(scrollTimerRef.current);
      }
    };
  }, []);

  const handleFocusCapture = (event: React.FocusEvent<HTMLDivElement>) => {
    onFocusCapture?.(event);
    if (!isFocusableInput(event.target)) {
      return;
    }

    const target = event.target;
    const scrollIntoSheetView = () => {
      if (typeof target.scrollIntoView === "function") {
        target.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
    };

    window.requestAnimationFrame(scrollIntoSheetView);

    if (typeof window !== "undefined" && window.visualViewport) {
      window.visualViewport.addEventListener("resize", scrollIntoSheetView, {
        once: true,
      });
    }

    if (scrollTimerRef.current !== null) {
      window.clearTimeout(scrollTimerRef.current);
    }
    scrollTimerRef.current = window.setTimeout(scrollIntoSheetView, 250);
  };

  return (
    <DrawerPortal>
      <DrawerOverlay />
      <DrawerPrimitive.Content
        ref={ref}
        onFocusCapture={handleFocusCapture}
        style={{
          ...viewportStyle,
          ...style,
        }}
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 flex h-auto max-h-[90dvh] flex-col overflow-hidden rounded-t-[2.5rem] border bg-background",
          className
        )}
        {...props}
      >
        <DrawerPrimitive.Handle className="mx-auto mt-4 h-2 w-[100px] shrink-0 rounded-full bg-muted" />
        {children}
      </DrawerPrimitive.Content>
    </DrawerPortal>
  );
});
DrawerContent.displayName = "DrawerContent";

const DrawerBody = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    data-vaul-no-drag=""
    className={cn(
      "min-h-0 flex-1 overflow-y-auto overscroll-contain",
      className
    )}
    {...props}
  />
);
DrawerBody.displayName = "DrawerBody";

const DrawerHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn("grid gap-1.5 p-4 text-center sm:text-left", className)}
    {...props}
  />
);
DrawerHeader.displayName = "DrawerHeader";

const DrawerFooter = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn("mt-auto flex flex-col gap-2 p-4", className)}
    {...props}
  />
);
DrawerFooter.displayName = "DrawerFooter";

const DrawerTitle = React.forwardRef<
  React.ElementRef<typeof DrawerPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DrawerPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DrawerPrimitive.Title
    ref={ref}
    className={cn(
      "text-lg font-semibold leading-none tracking-tight",
      className
    )}
    {...props}
  />
));
DrawerTitle.displayName = DrawerPrimitive.Title.displayName;

const DrawerDescription = React.forwardRef<
  React.ElementRef<typeof DrawerPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DrawerPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DrawerPrimitive.Description
    ref={ref}
    className={cn("text-sm text-muted-foreground", className)}
    {...props}
  />
));
DrawerDescription.displayName = DrawerPrimitive.Description.displayName;

export {
  Drawer,
  DrawerBody,
  DrawerPortal,
  DrawerOverlay,
  DrawerTrigger,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerFooter,
  DrawerTitle,
  DrawerDescription,
};
