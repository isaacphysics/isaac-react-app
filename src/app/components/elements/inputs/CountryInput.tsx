import {Immutable} from "immer";
import {ValidationUser} from "../../../../IsaacAppTypes";
import {FormGroup, Label} from "reactstrap";
import classNames from "classnames";
import React, {ChangeEvent} from "react";
import {useGetCountriesQuery, useGetPriorityCountriesQuery,} from "../../../state";
import {StyledDropdown} from "./DropdownInput";
import { useTranslation } from "react-i18next";

interface CountryInputProps {
    className?: string;
    userToUpdate: Immutable<ValidationUser>;
    setUserToUpdate: (user: Immutable<ValidationUser>) => void;
    countryCodeValid: boolean;
    submissionAttempted: boolean;
    idPrefix?: string;
    required: boolean;
    textOverride?: string;
    hideDescription?: boolean;
    label?: string;
}

export const CountryInput = ({className, userToUpdate, setUserToUpdate, countryCodeValid, submissionAttempted, idPrefix="account", required, textOverride, hideDescription, label}: CountryInputProps) => {
    const { t } = useTranslation();
    const {data: allCountryOptions} = useGetCountriesQuery();
    const {data: priorityCountryOptions} = useGetPriorityCountriesQuery();

    return <FormGroup className={className}>
        <Label htmlFor={`${idPrefix}-country-select`} className={classNames("fw-bold", (required ? "form-required" : "form-optional"))}>{label ?? t("account:account.country.label")}</Label>
        {!hideDescription && <p className="d-block input-description mb-2">
            {textOverride || t("site:account.country.description")}
        </p>}
        <StyledDropdown
            id={`${idPrefix}-country-select`}
            value={(userToUpdate && userToUpdate.countryCode) || undefined}
            defaultValue=""
            invalid={submissionAttempted && required && !countryCodeValid}
            feedback={t("account:account.country.validationError")}
            onChange={(e: ChangeEvent<HTMLInputElement>) =>
                setUserToUpdate(Object.assign({}, userToUpdate, e.target.value ? {countryCode: e.target.value} : {countryCode: null}))
            }
        >
            {priorityCountryOptions && Object.entries(priorityCountryOptions).map(
                ([countryCode, countryDisplayName]) => {
                    return <option key={countryCode} value={countryCode}>{countryDisplayName}</option>;
                }
            )}
            <option value="" /> {/* Empty option for spacing */}
            {allCountryOptions && Object.entries(allCountryOptions).map(
                ([countryCode, countryDisplayName]) => {
                    return <option key={countryCode} value={countryCode}>{countryDisplayName}</option>;
                }
            )}
        </StyledDropdown>
    </FormGroup>;
};
