import React, {useEffect, useMemo, useState} from "react";
import AsyncCreatableSelect from "react-select/async-creatable";
import {ValidationUser} from "../../../../IsaacAppTypes";
import {reactSelectDarkModeStyles, schoolNameWithTownAndPostcode, validateUserSchool} from "../../../services";
import throttle from "lodash/throttle";
import classNames from "classnames";
import {Immutable} from "immer";
import {useLazyGetSchoolByIdQuery, useLazySearchSchoolsQuery} from "../../../state";
import {FormFeedback, FormGroup, Label} from "reactstrap";
import { components, ControlProps, InputProps, SingleValueProps, ValueContainerProps } from "react-select";
import { StyledCheckbox } from "./StyledCheckbox";
import { School } from "../../../../IsaacApiTypes";
import { useTranslation } from "react-i18next";

interface SchoolInputProps {
    userToUpdate: Immutable<ValidationUser>;
    setUserToUpdate?: (user: Immutable<ValidationUser>) => void;
    submissionAttempted: boolean;
    className?: string;
    idPrefix?: string;
    disableInput?: boolean;
    required: boolean;
    hideDescription?: boolean;
    extraOptionsInDropdown?: ExtraSchoolOption[];
}
export type ExtraSchoolOption = "NOT_APPLICABLE" | "HOME_EDUCATED";
const NOT_APPLICABLE = "N/A";
const HOME_EDUCATED = "Home educated";

const schoolSearch = (searchFn: (school : string) => Promise<School[]>) => (schoolSearchText: string, setAsyncSelectOptionsCallback: (options: {value: string | School, label: string | undefined}[]) => void) => {
    searchFn(schoolSearchText).then((schools) => {
        setAsyncSelectOptionsCallback(schools.map((item) => ({value: item, label: schoolNameWithTownAndPostcode(item)})));
    }).catch((response) => {
        console.error("Error searching for schools. ", response);
    });
};
// Must define this debounced function _outside_ the component to ensure it doesn't get overwritten each rerender!
const throttledSchoolSearch = (searchFn: (school : string) => Promise<School[]>) => throttle(schoolSearch(searchFn), 450, {trailing: true, leading: true});

const customComponents = {
    IndicatorSeparator: () => null, 
    DropdownIndicator: () => null, 
    ValueContainer: ((props: ValueContainerProps) => <components.ValueContainer {...props} className="form-select border-0 ps-3" />) as () => React.JSX.Element, 
    Control: ((props: ControlProps) => <components.Control {...props} className="form-control p-0 rounded" />) as () => React.JSX.Element, 
    SingleValue: ((props: SingleValueProps) => <components.SingleValue {...props} className="ms-1" />) as () => React.JSX.Element, 
    Input: ((props: InputProps) => <components.Input {...props} className="ms-1" />) as () => React.JSX.Element };

export const SchoolInput = ({userToUpdate, setUserToUpdate, submissionAttempted, className, idPrefix="school", disableInput, required, hideDescription, extraOptionsInDropdown}: SchoolInputProps) => {
    const { t } = useTranslation();
    const notApplicableLabel = t("site:account.school.notAssociated");
    const extraSchoolOptions: Record<ExtraSchoolOption, {value: string, label: string}> = {
        NOT_APPLICABLE: {value: NOT_APPLICABLE, label: notApplicableLabel},
        HOME_EDUCATED: {value: HOME_EDUCATED, label: t("account:account.school.homeEducated")},
    };
    const [selectedSchoolObject, setSelectedSchoolObject] = useState<School | null>();

    const [searchSchools] = useLazySearchSchoolsQuery();
    const searchSchoolsFn = useMemo(() => throttledSchoolSearch(async (school: string) => {
        const { data, error } = await searchSchools({ query: school, countryCode: userToUpdate.countryCode || "" });
        if (data) {
            return data;
        }
        throw error;
    }), [searchSchools, userToUpdate.countryCode]);

    const [getSchoolById] = useLazyGetSchoolByIdQuery();
    // Get school associated with id
    function fetchSchool(id: string) {
        if (id !== "") {
            if (selectedSchoolObject?.schoolId !== id) {
                void getSchoolById(id).then(({data}) => {
                    if (data && data.length > 0) {
                        setSelectedSchoolObject(data[0]);
                    }
                });
            }
        } else {
            setSelectedSchoolObject(null);
        }
    }

    useEffect(() => {
        fetchSchool(userToUpdate.schoolId || "");
    // eslint-disable-next-line @eslint-react/exhaustive-deps
    }, [userToUpdate]);

    // Set schoolId or schoolOther
    function setUserSchool(school: any) {
        const {schoolId: _schoolId, schoolOther: _schoolOther, ...userWithoutSchoolInfo} = userToUpdate;
        if (school.schoolId) {
            setUserToUpdate?.({...userWithoutSchoolInfo, schoolId: school.schoolId});
            setSelectedSchoolObject(school);
        } else if (school) {
            setUserToUpdate?.({...userWithoutSchoolInfo, schoolOther: school});
            setSelectedSchoolObject(school);
        }
    }

    // Called when school input box option selected
    function handleSetSchool(newValue: {value: School | string} | null) {
        const {schoolId: _schoolId, schoolOther: _schoolOther, ...userWithoutSchoolInfo} = userToUpdate;
        if (newValue == null) {
            setSelectedSchoolObject(undefined);
            setUserToUpdate?.(userWithoutSchoolInfo);
        } else if (newValue && newValue.value) {
            setUserSchool(newValue.value);
        } else if (newValue) {
            setUserSchool(newValue);
        }
    }

    const schoolValue: {value: string | School, label: string | undefined} | undefined = (
        (selectedSchoolObject && selectedSchoolObject.schoolId ?
            {value: selectedSchoolObject.schoolId, label: schoolNameWithTownAndPostcode(selectedSchoolObject)} :
            (userToUpdate.schoolOther ?
                {value: "manually entered school", label: userToUpdate.schoolOther === NOT_APPLICABLE ? notApplicableLabel : userToUpdate.schoolOther} :
                undefined))
    );

    const randomNumber = Math.random();

    const isInvalid = submissionAttempted && required && !validateUserSchool(userToUpdate);
    return <FormGroup className={`school mb-4 ${className} `}>
        <Label htmlFor={`school-input-${randomNumber}`} className={classNames("fw-bold", (required ? "form-required" : "form-optional"))}>{t("common:label.school")}</Label>
        {!hideDescription && <p className="d-block input-description">
            {t("site:account.school.description")}
        </p>}
        {(extraOptionsInDropdown || userToUpdate.schoolOther !== NOT_APPLICABLE) && <React.Fragment>
            <AsyncCreatableSelect
                isClearable
                isDisabled={disableInput}
                inputId={`school-input-${randomNumber}`}
                placeholder={t("account:account.school.placeholder")}
                value={schoolValue}
                components={customComponents}
                className={classNames("basic-multi-select", {"react-select-error": isInvalid})}
                classNamePrefix="select"
                onChange={handleSetSchool}
                loadOptions={searchSchoolsFn}
                defaultOptions={extraOptionsInDropdown?.map(option => extraSchoolOptions[option])}
                filterOption={() => true}
                formatCreateLabel={(input) => t("account:account.school.useAsName", { schoolName: input })}
                styles={reactSelectDarkModeStyles}
            />
            {extraOptionsInDropdown && isInvalid && <div className="invalid-feedback d-block">
                {t("account:account.school.selectionRequired")}
            </div>}
        </React.Fragment>}

        {!extraOptionsInDropdown && ((userToUpdate.schoolOther == undefined && !(selectedSchoolObject && selectedSchoolObject.schoolName)) || userToUpdate.schoolOther == NOT_APPLICABLE) && <div className="d-flex flex-column mt-2 align-content-center">
            <StyledCheckbox
                type="checkbox" id={`${idPrefix}-not-associated-with-school`}
                checked={userToUpdate.schoolOther === NOT_APPLICABLE}
                color="solid"
                invalid={isInvalid}
                disabled={disableInput || !setUserToUpdate}
                onChange={(e => {
                    const {schoolId: _schoolId, schoolOther: _schoolOther, ...userWithoutSchoolInfo} = userToUpdate;
                    if (e.target.checked) {
                        setUserToUpdate?.({...userWithoutSchoolInfo, schoolOther: NOT_APPLICABLE});
                    } else {
                        setUserToUpdate?.(userWithoutSchoolInfo);
                    }
                })}
                label={<span>{notApplicableLabel}</span>} 
            >
            </StyledCheckbox>
            <FormFeedback>
                {t("account:account.school.validationError")}
            </FormFeedback>
        </div>}
    </FormGroup>;
};
