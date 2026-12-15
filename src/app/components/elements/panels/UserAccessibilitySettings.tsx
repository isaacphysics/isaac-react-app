import React from "react";
import { AccessibilitySettings } from "../../../../IsaacAppTypes";
import { MyAccountTab } from "./MyAccountTab";
import { StyledCheckbox } from "../inputs/StyledCheckbox";
import { isTeacherOrAbove, siteSpecific } from "../../../services";
import { useAppSelector } from "../../../state";
import { WithLinkableSetting } from "../WithLinkableSetting";
import { useTranslation } from "react-i18next";

interface UserAccessibilitySettingsProps {
    accessibilitySettings: Nullable<AccessibilitySettings>;
    setAccessibilitySettings: (as: AccessibilitySettings | ((oldAS?: AccessibilitySettings) => AccessibilitySettings)) => void;
}

export const UserAccessibilitySettings = ({ accessibilitySettings, setAccessibilitySettings }: UserAccessibilitySettingsProps) => {
    const { t } = useTranslation();
    const user = useAppSelector(state => state?.user);

    return <MyAccountTab
        leftColumn={<>
            <h2 className="h3">{t("account:account.accessibility.title")}</h2>
            <p>{t("account:account.accessibility.description")}</p>
        </>}
        rightColumn={<>
            <div className="pt-2"/>
            <WithLinkableSetting id={"reduced-motion-feature"}>
                <b><StyledCheckbox checked={accessibilitySettings?.REDUCED_MOTION ?? false}
                    onChange={e => {
                        setAccessibilitySettings((oldDs) => ({...oldDs, REDUCED_MOTION: e.target.checked}));
                    }}
                    color={siteSpecific("primary", "")}
                    label={<p>{t("account:account.accessibility.reducedMotion.label")}</p>}
                    id={"reduced-motion"}
                    aria-describedby="reduced-motion-helptext"
                    removeVerticalOffset
                /></b>
                <p>{t("account:account.accessibility.reducedMotion.helpText")}</p>
            </WithLinkableSetting>
            <WithLinkableSetting id={"show-inaccessible-warning-feature"}>
                <b><StyledCheckbox 
                    checked={accessibilitySettings?.SHOW_INACCESSIBLE_WARNING ?? isTeacherOrAbove(user)}
                    onChange={e => {
                        setAccessibilitySettings((oldDs) => ({...oldDs, SHOW_INACCESSIBLE_WARNING: e.target.checked}));
                    }}
                    color={siteSpecific("primary", "")}
                    label={<p>{t("account:account.accessibility.inaccessibleWarning.label")}</p>}
                    id={"show-inaccessible-tag"}
                    aria-describedby="show-inaccessible-helptext"
                    removeVerticalOffset
                /></b>
                <p id="show-inaccessible-helptext">{t("account:account.accessibility.inaccessibleWarning.helpText")}</p>
            </WithLinkableSetting>
            <WithLinkableSetting id={"non-dragging-movement-feature"}>
                <b><StyledCheckbox checked={accessibilitySettings?.NON_DRAGGING_INPUTS ?? false}
                    onChange={e => {
                        setAccessibilitySettings((oldDs) => ({...oldDs, NON_DRAGGING_INPUTS: e.target.checked}));
                    }}
                    color={siteSpecific("primary", "")}
                    label={<p>{t("account:account.accessibility.nonDraggingInputs.label")}</p>}
                    id={"non-dragging-movement"}
                    aria-describedby="non-dragging-movement-helptext"
                    removeVerticalOffset
                /></b>
                <p id="non-dragging-helptext">{t("account:account.accessibility.nonDraggingInputs.helpText")}</p>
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
                    label={<p>{t("account:account.accessibility.mathml.label")}</p>}
                    id={"prefer-mathml"}
                    aria-describedby="mathml-helptext"
                    removeVerticalOffset
                /></b>
                <p id="mathml-helptext">{t("account:account.accessibility.mathml.helpText")}</p>
            </WithLinkableSetting>
        </>}
    />;
};
