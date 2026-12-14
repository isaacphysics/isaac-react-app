import React from "react";
import {KEY, persistence, siteSpecific} from "../../services";
import { Input, Label } from "reactstrap";
import { useTranslation } from "react-i18next";

interface AnonymisationCheckboxesProps {
    className?: string
}

export const AnonymisationCheckboxes = ({className}: AnonymisationCheckboxesProps) => {
    const { t } = useTranslation();
    return <div className={className}>
        <div>
            <Input
                type="checkbox" id={"anonymise-users-checkbox"}
                checked={persistence.load(KEY.ANONYMISE_USERS) === "YES"}
                onChange={e => {
                    persistence.save(KEY.ANONYMISE_USERS, e.target.checked ? "YES": "NO");
                    if (!e.target.checked) {
                        persistence.save(KEY.ANONYMISE_GROUPS, "NO");
                    }
                    window.location.reload();
                }}
                className={siteSpecific("mb-1", "mt-1")}
            />
            <Label htmlFor="anonymise-users-checkbox" className="ms-2 mb-0">{t("admin:admin.anonymisation.usersOnlyLabel")}</Label>
        </div>
        <div>
            <Input
                type="checkbox" id={"anonymise-groups-checkbox"}
                checked={persistence.load(KEY.ANONYMISE_GROUPS) === "YES"}
                onChange={e => {
                    persistence.save(KEY.ANONYMISE_GROUPS, e.target.checked ? "YES": "NO");
                    if (e.target.checked) {
                        persistence.save(KEY.ANONYMISE_USERS, "YES");
                    }
                    window.location.reload();
                }}
                className={siteSpecific("", "mt-1")}
            />
            <Label htmlFor="anonymise-groups-checkbox" className="ms-2 mb-0">{t("admin:admin.anonymisation.groupsLabel")}</Label>
        </div>
    </div>;
};
