import React from "react";
import { DisplaySettings } from "../../../../IsaacAppTypes";
import { MyAccountTab } from "./MyAccountTab";
import { Alert, Label } from "reactstrap";
import { LightnessTheme, lightnessThemes, useLightnessTheme } from "../../../services/theme";
import classNames from "classnames";
import { Link } from "react-router-dom";
import { Trans, useTranslation } from "react-i18next";
import { RevisionModeInput } from "./UserBetaFeatures";

interface UserPreferencesProps {
    displaySettings: DisplaySettings;
    setDisplaySettings: (ds: DisplaySettings | ((oldDs?: DisplaySettings) => DisplaySettings)) => void;
    editingOtherUser: boolean;
}

interface ThemeSelectorProps {
    theme: LightnessTheme;
    isSelected: boolean;
    onChange: () => void;
}

const ThemeSelector = ({theme, isSelected, onChange}: ThemeSelectorProps) => {
    return <button type="button" aria-pressed={isSelected} className={classNames("d-flex flex-column gap-2 theme-preview", { "active": isSelected })} onClick={() => !isSelected && onChange()}>
        <img id={theme.value} src={theme.value === "light" ? "/assets/phy/theming/theme-preview-light.svg" : "/assets/phy/theming/theme-preview-dark.svg"} alt={theme.displayName} />
        <Label htmlFor={theme.value}>{theme.displayName}</Label>
    </button>;
};

export const UserPreferences = ({displaySettings, setDisplaySettings, editingOtherUser}: UserPreferencesProps) => {
    const { t } = useTranslation();

    return <MyAccountTab
        leftColumn={<>
            <h2 className="h3">{t("account:account.userPreferences.title")}</h2>
        </>}
        rightColumn={<>
            {!editingOtherUser && <section className="mb-4">
                <h3 className="h4 mb-3">{t("account:account.userPreferences.revisionModeLabel")}</h3>
                <b><RevisionModeInput displaySettings={displaySettings} setDisplaySettings={setDisplaySettings}/></b>
                <p id="revision-helptext">{t("account:account.userPreferences.themeDescription")}</p>
            </section>}
            <h3 className="h4">{t("account:account.userPreferences.themeLabel")}</h3>
            <span>{t("account:account.userPreferences.themeDescription")}</span>
            <div className="d-flex gap-4 mt-4">
                {Object.values(lightnessThemes).map((theme) => <ThemeSelector 
                    key={theme.value}
                    theme={theme}
                    isSelected={theme.value === (displaySettings.DARK_MODE ? "dark" : "light")}
                    onChange={() => setDisplaySettings?.(prev => ({...prev, DARK_MODE: theme.value === "dark"}))}
                />)}
            </div>
            <Alert color="warning" className="mt-4">
                <Trans i18nKey="account:account.userPreferences.themeWarning" components={{ lineBreak1: <br />, lineBreak2: <br />, contactLink: <Link to="/contact?subject=Dark%20mode%20issue" /> }} />
            </Alert>
        </>}
    />;
};
