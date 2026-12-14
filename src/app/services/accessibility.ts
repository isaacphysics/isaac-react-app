import { useCallback, useEffect, useState } from "react";
import { AppState, selectors, useAppDispatch, useAppSelector } from "../state";
import { isLoggedIn, isTeacherOrAbove } from "./user";
import { below, isTouchDevice, useDeviceSize } from "./device";
import { isDefined } from "./miscUtils";
import { ACTION_TYPE } from "./constants";

export const useReducedMotion = () => {
    const { ACCESSIBILITY: accessibilitySettings } = useAppSelector((state: AppState) => state?.userPreferences) || {};
    const [reducedMotion, setReducedMotion] = useState<boolean>(false);

    const updateReducedMotion = useCallback(() => {
        setReducedMotion(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || (accessibilitySettings?.REDUCED_MOTION ?? false));
    }, [accessibilitySettings?.REDUCED_MOTION]);

    useEffect(() => {
        // update reduced motion on accessibility settings' first load & on change
        updateReducedMotion();
    }, [updateReducedMotion]);

    useEffect(() => {
        // listen for browser media query changes to update setting
        const mediaQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
        const listener = updateReducedMotion;
        mediaQuery?.addEventListener('change', listener);
        return () => {
            mediaQuery?.removeEventListener('change', listener);
        };
    }, [updateReducedMotion]);

    return reducedMotion;
};

export function useDragAndDropAccessibility() {
    const dispatch = useAppDispatch();
    const deviceSize = useDeviceSize();
    const accessibilityType = useAppSelector(selectors.accessibility.type);

    // Drag and drop is disabled if the user is on a very small screen, if they have selected a manual accessibility override, 
    // if they have selected non-dragging inputs as an accessibility preference, or if they are on a touch device and haven't explicitly enabled it.
    const dragAndDropEnabled = deviceSize === "xs" ? false 
        : (isDefined(accessibilityType) && (accessibilityType.MANUAL_OVERRIDE || accessibilityType?.NON_DRAGGING_INPUTS))
            ? !accessibilityType?.NON_DRAGGING_INPUTS
            : !(isTouchDevice() && below['md'](deviceSize));

    const toggleDragAndDropEnabled = () => {
        dispatch({type: ACTION_TYPE.ACCESSIBILITY_TYPE_SET, accessibilityType: {"NON_DRAGGING_INPUTS": dragAndDropEnabled}});
    };

    return { dragAndDropEnabled, toggleDragAndDropEnabled };
}

export const ACCESSIBILITY_TAGS = ["access:visual", "access:motor"] as const;

interface AccessibilityWarning {
    label: string;
    description: string;
    icon: string;
}

export const ACCESSIBILITY_WARNINGS: Record<typeof ACCESSIBILITY_TAGS[number], AccessibilityWarning> = {
    "access:visual": {
        label: "Visual interpretation",
        description: "This content uses visual elements that may be inaccessible to screen readers.",
        icon: "icon-access-visual",
    },
    "access:motor": {
        label: "Fine motor skills",
        description: "This content uses interactive elements that may be inaccessible to some users.",
        icon: "icon-access-motor",
    },
};

export const getAccessibilityTags = (tags?: string[]) : typeof ACCESSIBILITY_TAGS[number][] => {
    return (tags?.filter(tag => tag.startsWith("access:")) || []) as typeof ACCESSIBILITY_TAGS[number][];
};

export const useAccessibilitySettings = () => {
    // since SHOW_INACCESSIBLE_WARNING must default to true for teachers in spite of potentially being undefined, we must use this hook over accessing the state directly
    const accessibilitySettings = useAppSelector((state: AppState) => state?.userPreferences?.ACCESSIBILITY);
    const user = useAppSelector((state: AppState) => state?.user);

    // return a copy rather than mutating the store to avoid saving default as user's preference
    return {
        ...accessibilitySettings,
        SHOW_INACCESSIBLE_WARNING: accessibilitySettings?.SHOW_INACCESSIBLE_WARNING ?? (isTeacherOrAbove(user) || !isLoggedIn(user)),
    };
};
