import React, {useState} from "react";
import {Button, Card, CardBody, Col, Form, FormFeedback, FormGroup, Row,} from "reactstrap";
import {TitleAndBreadcrumb} from "../elements/TitleAndBreadcrumb";
import {
    confirmThen,
    EMAIL_PREFERENCE_DEFAULTS,
    FIRST_LOGIN_STATE,
    isAda,
    isPhy,
    isTeacherOrAbove,
    KEY,
    persistence,
    schoolNameWithTownAndPostcode,
    SITE_TITLE,
    siteSpecific,
    TEACHER_ACCOUNT_REQUEST_SUBJECT,
    teacherAccountRequestMessage,
    trackEvent,
    TUTOR_ACCOUNT_REQUEST_SUBJECT,
    tutorAccountRequestMessage,
    validateCountryCode,
    validateDob,
    validateEmail,
    validateName,
    validateUserGender,
    validateUserSchool
} from "../../services";
import {getRTKQueryErrorMessage, mutationSucceeded, requestCurrentUser, selectors, useAppDispatch, useAppSelector, useCreateNewMutation, useLazyGetSchoolByIdQuery, useSubmitContactFormMutation, useUpdateCurrentMutation, useUpgradeToTeacherAccountMutation} from "../../state";
import {Immutable} from "immer";
import {ValidationUser} from "../../../IsaacAppTypes";
import {SchoolInput, ExtraSchoolOption} from "../elements/inputs/SchoolInput";
import {CountryInput} from "../elements/inputs/CountryInput";
import {SetPasswordInput} from "../elements/inputs/SetPasswordInput";
import {UserRole} from "../../../IsaacApiTypes";
import {FamilyNameInput, GivenNameInput} from "../elements/inputs/NameInput";
import {EmailInput} from "../elements/inputs/EmailInput";
import {GenderInput} from "../elements/inputs/GenderInput";
import {ExigentAlert} from "../elements/ExigentAlert";
import classNames from "classnames";
import {StyledCheckbox} from "../elements/inputs/StyledCheckbox";
import {DobInput} from "../elements/inputs/DobInput";
import {SignupTab} from "../elements/panels/SignupTab";
import {scheduleTeacherOnboardingModalForNextOverviewVisit} from "../elements/modals/AdaTeacherOnboardingModal";
import { useNavigate } from "react-router";
import { PageContainer } from "../elements/layout/PageContainer";
import { LoginFlowLayout } from "./loginFlow/LoginFlowLayout";
import { Trans, useTranslation } from "react-i18next";
import { TransAnchor } from "../elements/TransAnchor";

interface RegistrationSetDetailsProps {
    userRole: UserRole
}

type PhyStep = "details" | "about";

export const RegistrationSetDetails = ({userRole}: RegistrationSetDetailsProps) => {
    const { t } = useTranslation();

    const user = useAppSelector(selectors.user.orNull);
    const isSSO = user?.loggedIn && user.role === "STUDENT";

    const navigate = useNavigate();
    const [attemptedSignUp, setAttemptedSignUp] = useState(false);
    const [registrationUser, setRegistrationUser] = useState<Immutable<ValidationUser>>(
        Object.assign({
            email: undefined,
            dateOfBirth: undefined,
            password: null,
            familyName: undefined,
            givenName: undefined,
            // Isaac only creates student accounts directly; tutor and teacher accounts are requested afterwards
            role: siteSpecific("STUDENT", userRole),
            teacherAccountPending: undefined
        }, user)
    );

    const dispatch = useAppDispatch();
    const [createNewUser, {error: createNewUserError}] = useCreateNewMutation();
    const [updateCurrentUser, {error: updateCurrentUserError}] = useUpdateCurrentMutation();
    const [upgradeToTeacherAccount] = useUpgradeToTeacherAccountMutation();
    const [submitContactForm] = useSubmitContactFormMutation();
    const [getSchoolById] = useLazyGetSchoolByIdQuery();

    const [passwordValid, setPasswordValid] = useState(false);
    const [tosAccepted, setTosAccepted] = useState(false);

    const phyCombinedSteps = isSSO && userRole === "STUDENT";
    const [phyStep, setPhyStep] = useState<PhyStep>("details");
    const showSchoolInput = isAda || userRole !== "TUTOR";
    const phyExtraSchoolOptions: ExtraSchoolOption[] = userRole === "STUDENT" ? ["NOT_APPLICABLE", "HOME_EDUCATED"] : [];
    const showEmailInput = !isSSO || (isPhy && userRole !== "STUDENT");
    const showDetailsInputs = isAda || phyStep === "details";
    const showAboutInputs = isAda || phyCombinedSteps || phyStep === "about";

    const emailIsValid = registrationUser.email && validateEmail(registrationUser.email);
    const givenNameIsValid = validateName(registrationUser.givenName);
    const familyNameIsValid = validateName(registrationUser.familyName);
    const schoolIsValid = validateUserSchool(registrationUser);
    const countryCodeIsValid = validateCountryCode(registrationUser.countryCode);
    const dobValid = validateDob(registrationUser.dateOfBirth);
    const isGenderValid = validateUserGender(registrationUser);

    const detailsValid = familyNameIsValid && givenNameIsValid &&
        (isSSO || passwordValid) && (!showEmailInput || emailIsValid) && tosAccepted;
    const aboutValid = countryCodeIsValid && dobValid && isGenderValid &&
        (!showSchoolInput || schoolIsValid || (isAda && userRole === 'STUDENT'));

    const continueToPhyNextStep = async () => {
        await dispatch(requestCurrentUser()); // Make sure the user is logged in locally before moving on
        let requestFailed = false;
        if (userRole === "TUTOR") {
            const response = await submitContactForm({
                firstName: registrationUser.givenName ?? "",
                lastName: registrationUser.familyName ?? "",
                emailAddress: registrationUser.email ?? "",
                subject: TUTOR_ACCOUNT_REQUEST_SUBJECT,
                message: tutorAccountRequestMessage({
                    firstName: registrationUser.givenName ?? "",
                    lastName: registrationUser.familyName ?? "",
                    reason: t("sci:auth.loginFlow.details.tutorRequestReason")
                }),
            });
            requestFailed = !mutationSucceeded(response);
        } else if (userRole === "TEACHER") {
            let school = registrationUser.schoolOther;
            if (registrationUser.schoolId) {
                const {data} = await getSchoolById(registrationUser.schoolId);
                if (data && data.length > 0) school = schoolNameWithTownAndPostcode(data[0]);
            }
            const response = await submitContactForm({
                firstName: registrationUser.givenName ?? "",
                lastName: registrationUser.familyName ?? "",
                emailAddress: registrationUser.email ?? "",
                subject: TEACHER_ACCOUNT_REQUEST_SUBJECT,
                message: teacherAccountRequestMessage({
                    firstName: registrationUser.givenName ?? "",
                    lastName: registrationUser.familyName ?? "",
                    school,
                    otherInformation: t("sci:auth.loginFlow.details.teacherRequestOtherInfo"),
                }),
            });
            requestFailed = !mutationSucceeded(response);
        }
        void navigate(
            {STUDENT: "/register/connect", TUTOR: "/register/tutor/info", TEACHER: "/register/teacher/submitted"}[userRole as "STUDENT" | "TUTOR" | "TEACHER"],
            {state: {requestFailed}}
        );
    };

    const register = async () => {
        persistence.session.save(KEY.FIRST_LOGIN, FIRST_LOGIN_STATE.FIRST_LOGIN);

        const isTeacherSSO = isSSO && userRole === "TEACHER";

        if (isAda && isTeacherOrAbove({ role: userRole })) {
            scheduleTeacherOnboardingModalForNextOverviewVisit();
        }

        // stop the Required account information modal appearing before the signup flow has completed
        persistence.save(KEY.REQUIRED_MODAL_SHOWN_TIME, new Date().toString());

        setAttemptedSignUp(true);

        if (isSSO) {
            const response = await updateCurrentUser({
                currentUser: user,
                updatedUser: registrationUser,
                userPreferences: {EMAIL_PREFERENCE: EMAIL_PREFERENCE_DEFAULTS},
                registeredUserContexts: undefined,
                passwordCurrent: null,
                redirect: false
            });

            if (isPhy) {
                if (mutationSucceeded(response)) {
                    await continueToPhyNextStep();
                }
                return;
            }

            if (isAda && isTeacherSSO) {
                // if the user came via SSO (and thus has a student account already), but they want to upgrade to a teacher, do that here
                const response = await upgradeToTeacherAccount();
                if (mutationSucceeded(response)) {
                    await dispatch(requestCurrentUser()); // Refresh user details locally
                }

                if (user.emailVerificationStatus !== "VERIFIED") {
                    void navigate('/verifyemail');
                } else {
                    void navigate('/register/preferences');
                }
            }

            if (userRole === "STUDENT") {
                void navigate('/register/connect');
            }
        } else {
            Object.assign(registrationUser, {loggedIn: false});

            trackEvent("registration", { props: { provider: "SEGUE" } });

            const response = await createNewUser({
                newUser: registrationUser,
                newUserPreferences: {EMAIL_PREFERENCE: EMAIL_PREFERENCE_DEFAULTS},
                newUserContexts: undefined,
                passwordCurrent: null,
                redirect: isAda
            });

            if (isPhy && mutationSucceeded(response)) {
                await continueToPhyNextStep();
            }
        }
    };

    const submit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setAttemptedSignUp(true);

        if (isPhy && phyStep === "details" && !phyCombinedSteps) {
            if (detailsValid) {
                setPhyStep("about");
                setAttemptedSignUp(false);
                window.scrollTo(0, 0);
            }
        } else if ((isPhy && phyStep === "about") ? aboutValid : (detailsValid && aboutValid)) {
            void register();
        }
    };

    const goBack = () => {
        if (isPhy && phyStep === "about") {
            setPhyStep("details");
        } else if (isPhy && isSSO) {
            // the account already exists, so only the choice of role can be revisited
            void navigate("/register/role?method=sso");
        } else if (userRole === "STUDENT") {
            confirmThen(
                t("account:auth.registration.goBackConfirm"),
                () => navigate("/register/student/age"));
        }
        else { // teachers skip age check
            confirmThen(
                t("account:auth.registration.goBackConfirm"),
                () => navigate(siteSpecific("/register/role", "/register")));
        }
    };

    const error = (createNewUserError || updateCurrentUserError) &&
        <ExigentAlert color="warning">
            <p className="alert-heading fw-bold">{t("account:auth.registration.errorHeading")}</p>
            {createNewUserError && <p>{getRTKQueryErrorMessage(createNewUserError).message}</p>}
            {updateCurrentUserError && <p>{getRTKQueryErrorMessage(updateCurrentUserError).message}</p>}
        </ExigentAlert>;

    const nameInputs = <div className={siteSpecific("row row-cols-1 row-cols-sm-2", "")}>
        <GivenNameInput
            className={siteSpecific("mb-3", "mb-4")}
            userToUpdate={registrationUser}
            setUserToUpdate={setRegistrationUser}
            nameValid={!!givenNameIsValid}
            submissionAttempted={attemptedSignUp}
            required={true}
        />
        <FamilyNameInput
            className={siteSpecific("mb-3", "my-4")}
            userToUpdate={registrationUser}
            setUserToUpdate={setRegistrationUser}
            nameValid={!!familyNameIsValid}
            submissionAttempted={attemptedSignUp}
            required={true}
        />
    </div>;

    const emailAndPasswordInputs = <>
        {showEmailInput && <EmailInput
            className={siteSpecific("mb-3", "my-4")}
            userToUpdate={registrationUser}
            setUserToUpdate={setRegistrationUser}
            submissionAttempted={attemptedSignUp}
            emailIsValid={!!emailIsValid}
            required={true}
        />}
        {!isSSO && <SetPasswordInput
            className={siteSpecific("mb-3", "my-4")}
            password={registrationUser.password}
            onChange={(password) => setRegistrationUser(Object.assign({}, registrationUser, {password: password}))}
            onValidityChange={setPasswordValid}
            submissionAttempted={attemptedSignUp}
            required={true}
        />}
    </>;

    const locationInputs = <div className={siteSpecific("row row-cols-1 row-cols-sm-2", "")}>
        <CountryInput
            className={siteSpecific("mb-3", "my-4")}
            userToUpdate={registrationUser}
            setUserToUpdate={setRegistrationUser}
            countryCodeValid={countryCodeIsValid}
            submissionAttempted={attemptedSignUp}
            required={true}
            hideDescription={isPhy}
            label={isPhy ? (userRole === "STUDENT" ? t("sci:auth.loginFlow.details.countryStudent") : t("sci:auth.loginFlow.details.countryTeacher")) : undefined}
        />
        {showSchoolInput && <SchoolInput
            className={siteSpecific("mb-3", "my-4")}
            userToUpdate={registrationUser}
            setUserToUpdate={setRegistrationUser}
            submissionAttempted={attemptedSignUp}
            required={isPhy || isTeacherOrAbove({ role: userRole })}
            hideDescription={isPhy}
            extraOptionsInDropdown={isPhy ? phyExtraSchoolOptions : undefined}
        />}
    </div>;

    const dobInput = <DobInput
        userToUpdate={registrationUser}
        setUserToUpdate={setRegistrationUser}
        submissionAttempted={attemptedSignUp}
    />;

    const genderInput = <GenderInput
        className={siteSpecific("mb-3", "mt-4 mb-7")}
        userToUpdate={registrationUser}
        setUserToUpdate={setRegistrationUser}
        submissionAttempted={attemptedSignUp}
        required={isAda}
        hideDescription={isPhy}
    />;

    const termsInput = <FormGroup className={siteSpecific("form-group mb-0", "form-group my-4")}>
        <StyledCheckbox
            id="tos-confirmation"
            name="tos-confirmation"
            type="checkbox"
            color={siteSpecific("primary", "")}
            checked={tosAccepted}
            onChange={(e) => setTosAccepted(e?.target.checked)}
            invalid={attemptedSignUp && !tosAccepted}
            label={<span className={classNames({"form-required": isPhy})}><Trans
                i18nKey="account:auth.registration.termsAccept"
                components={{
                    termsLink: <TransAnchor href="/terms" target="_blank" />,
                }}
            /></span>}
        />
        <FormFeedback className="mt-0">
            {t("account:auth.registration.termsRequired")}
        </FormFeedback>
    </FormGroup>;

    if (isPhy) {
        const detailsDescription = userRole === "TEACHER"
            ? (<>
                <p>{t("sci:auth.loginFlow.details.teacherEmailNote")}</p>
                <p>{t("sci:auth.loginFlow.details.teacherEmailVisible")}</p>
            </>)
            : <p>{t("sci:auth.loginFlow.details.changeLater")}</p>;

        return <LoginFlowLayout heading={showDetailsInputs ? t("sci:auth.loginFlow.details.detailsHeading", {siteTitle: SITE_TITLE}) : t("sci:auth.loginFlow.details.aboutHeading")} headingClassName="h3">
            {error}
            <Form onSubmit={submit} noValidate>
                {showDetailsInputs
                    ? <>
                        {detailsDescription}
                        {nameInputs}
                        {emailAndPasswordInputs}
                    </>
                    : <>
                        <p className={classNames({"mb-2": userRole === "TEACHER"})}>
                            {showSchoolInput
                                ? t("sci:auth.loginFlow.details.aboutRequiredCountryAndSchool")
                                : t("sci:auth.loginFlow.details.aboutRequiredCountry")}
                        </p>
                        {userRole === "TEACHER" && <p>{t("sci:auth.loginFlow.details.traineeTeacherSchool")}</p>}
                    </>
                }
                {showAboutInputs && <>
                    {locationInputs}
                    {dobInput}
                    {genderInput}
                </>}
                {showDetailsInputs && termsInput}
                <div className="login-flow-actions">
                    <Button type="submit" color="solid" block>{t("common:button.continue")}</Button>
                    <Button color="keyline" block onClick={goBack}>{t("sci:auth.loginFlow.goBack")}</Button>
                </div>
            </Form>
        </LoginFlowLayout>;
    }

    return <PageContainer
        pageTitle={
            <TitleAndBreadcrumb currentPageTitle={t("account:auth.registration.pageTitle", { siteTitle: SITE_TITLE })} className="mb-4" icon={{type: "icon", icon: "icon-account"}} />
        }
    >
        <Card className="my-7">
            <CardBody>
                {error}
                <SignupTab
                    leftColumn = {<h2 className="h3">Create your {userRole.toLowerCase()} account</h2>}
                    rightColumn = {<Form onSubmit={submit}>
                        {nameInputs}
                        {emailAndPasswordInputs}
                        <hr className="my-4 text-center" />
                        {locationInputs}
                        <hr className="my-4 text-center" />
                        {dobInput}
                        {genderInput}
                        <hr className="my-4 text-center" />
                        {termsInput}
                        <hr className="text-center"/>
                        <Row className="justify-content-end">
                            <Col className="d-flex justify-content-end" xs={12} sm={4} lg={6}>
                                <Button className="mt-2 w-100" color="keyline" onClick={goBack}>{t("common:button.back")}</Button>
                            </Col>
                            <Col xs={12} sm={5} lg={6}>
                                <Button type="submit" value="Continue" className="mt-2 w-100" color="solid">{t("common:button.continue")}</Button>
                            </Col>
                        </Row>
                    </Form>}
                />
            </CardBody>
        </Card>
    </PageContainer>;
};
