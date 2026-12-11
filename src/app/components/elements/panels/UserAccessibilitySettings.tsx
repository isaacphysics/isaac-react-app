import React from "react";
import { AccessibilitySettings } from "../../../../IsaacAppTypes";
import { MyAccountTab } from "./MyAccountTab";
import { StyledCheckbox } from "../inputs/StyledCheckbox";
import { isTeacherOrAbove, siteSpecific } from "../../../services";
import { useAppSelector } from "../../../state";
import { WithLinkableSetting } from "../WithLinkableSetting";

interface UserAccessibilitySettingsProps {
    accessibilitySettings: Nullable<AccessibilitySettings>;
    setAccessibilitySettings: (as: AccessibilitySettings | ((oldAS?: AccessibilitySettings) => AccessibilitySettings)) => void;
}

export const UserAccessibilitySettings = ({ accessibilitySettings, setAccessibilitySettings }: UserAccessibilitySettingsProps) => {
    const user = useAppSelector(state => state?.user);

    return <MyAccountTab
        leftColumn={<>
            <h2 className="h3">Accessibility settings</h2>
            <p>Here you can manage various accessibility features across the site.</p>
        </>}
        rightColumn={<>
            <div className="pt-2"/>
            <WithLinkableSetting id={"reduced-motion-feature"}>
                <b><StyledCheckbox checked={accessibilitySettings?.REDUCED_MOTION ?? false}
                    onChange={e => {
                        setAccessibilitySettings((oldDs) => ({...oldDs, REDUCED_MOTION: e.target.checked}));
                    }}
                    color={siteSpecific("primary", "")}
                    label={<p>Prefer reduced motion</p>}
                    id={"reduced-motion"}
                    aria-describedby="reduced-motion-helptext"
                    removeVerticalOffset
                /></b>
                <p>{`Enabling this will reduce motion effects on the platform. Browser preference will take priority over this setting.`}</p>
            </WithLinkableSetting>
            <WithLinkableSetting id={"show-inaccessible-warning-feature"}>
                <b><StyledCheckbox 
                    checked={accessibilitySettings?.SHOW_INACCESSIBLE_WARNING ?? isTeacherOrAbove(user)}
                    onChange={e => {
                        setAccessibilitySettings((oldDs) => ({...oldDs, SHOW_INACCESSIBLE_WARNING: e.target.checked}));
                    }}
                    color={siteSpecific("primary", "")}
                    label={<p>Warn about inaccessible content</p>}
                    id={"show-inaccessible-tag"}
                    aria-describedby="show-inaccessible-helptext"
                    removeVerticalOffset
                /></b>
                <p id="show-inaccessible-helptext">{`Enabling this will display warnings on certain content that may be inaccessible to assistive technologies.`}</p>
            </WithLinkableSetting>
            <WithLinkableSetting id={"non-dragging-movement-feature"}>
                <b><StyledCheckbox checked={accessibilitySettings?.NON_DRAGGING_INPUTS ?? false}
                    onChange={e => {
                        setAccessibilitySettings((oldDs) => ({...oldDs, NON_DRAGGING_INPUTS: e.target.checked}));
                    }}
                    color={siteSpecific("primary", "")}
                    label={<p>Enable non-dragging alternative inputs</p>}
                    id={"non-dragging-movement"}
                    aria-describedby="non-dragging-movement-helptext"
                    removeVerticalOffset
                /></b>
                <p id="non-dragging-helptext">{`Enabling this will allow you to use alternative input methods that don't require dragging for certain question types (e.g. drag-and-drop).`}</p>
            </WithLinkableSetting>
            {/* Seperate maths-specific setting from the general site-wide accessibility settings */}
            <div className="section-divider" />
            <div className="pt-2"/>
            <WithLinkableSetting id={"prefer-mathml-feature"}>
                <b><StyledCheckbox checked={accessibilitySettings?.PREFER_MATHML ?? false}
                    onChange={e => {
                        setAccessibilitySettings((oldDs) => ({...oldDs, PREFER_MATHML: e.target.checked}));
                    }}
                    color={siteSpecific("primary", "")}
                    label={<p>Use MathML for accessible maths</p>}
                    id={"prefer-mathml"}
                    aria-describedby="mathml-helptext"
                    removeVerticalOffset
                /></b>
                <p id="mathml-helptext">{`With this setting you can toggle between using alternative text or MathML for mathematical equations.`}</p>
            </WithLinkableSetting>
        </>}
    />;
};
