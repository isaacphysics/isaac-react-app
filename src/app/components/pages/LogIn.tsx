import classNames from "classnames";
import React, { useRef, useEffect } from "react";
import { Navigate, Form, Link } from "react-router";
import { Container, Row, Col, Card, CardBody, Button } from "reactstrap";
import { SITE_TITLE, siteSpecific, isAda, isPhy } from "../../services";
import { useAppSelector, selectors } from "../../state";
import { GoogleSignInButton } from "../elements/GoogleSignInButton";
import { StyledCheckbox } from "../elements/inputs/StyledCheckbox";
import { MetaDescription } from "../elements/MetaDescription";
import { MicrosoftSignInButton } from "../elements/MicrosoftSignInButton";
import { RaspberryPiSignInButton } from "../elements/RaspberryPiSignInButton";
import { Loading } from "../handlers/IsaacSpinner";
import { TFAInput, EmailPasswordInputs, PasswordResetButton, SSOHelpLink } from "../elements/LogInInputs";
import { useLoginLogic } from "../../services/login";
import { useNavigate } from "react-router";
import { LoginFlowLayout } from "./loginFlow/LoginFlowLayout";

export const LogIn = () => {

    const navigate = useNavigate();
    const user = useAppSelector(selectors.user.orNull);

    const {loginFunctions, setStateFunctions, loginValues} = useLoginLogic();
    const {attemptLogIn, signUp, validateAndLogIn} = loginFunctions;
    const {setEmail, setPassword, setRememberMe, setPasswordResetAttempted} = setStateFunctions;
    const {email, totpChallengePending, errorMessage, logInAttempted, passwordResetAttempted, rememberMe, isValidEmail, isValidPassword} = loginValues;

    const headingRef = useRef<HTMLHeadingElement>(null);
    const subHeadingRef = useRef<HTMLHeadingElement>(null);

    useEffect( () => {
        document.title = "Login – " + SITE_TITLE;
        if (!(window as any).followedAtLeastOneSoftLink) {
            return;
        }
        const mainHeading = headingRef.current;
        const subHeading = subHeadingRef.current;
        if (totpChallengePending && subHeading) {
            subHeading.focus();
        } else if (mainHeading) {
            mainHeading.focus();
        }
    }, [totpChallengePending]);

    if (user && user.loggedIn) {
        return logInAttempted ? <Loading/> : <Navigate to="/"/>;
    }

    const metaDescription = siteSpecific(
        "Log in to Isaac to learn and track your progress.",
        "Log in to your Ada Computer Science account to access hundreds of computer science topics and questions.");

    const emailPasswordInputs = <EmailPasswordInputs
        setEmail={setEmail} setPassword={setPassword}
        validEmail={isValidEmail} logInAttempted={logInAttempted}
        passwordResetAttempted={passwordResetAttempted} validPassword={isValidPassword}
        errorMessage={errorMessage} displayLabels={true} />;

    const rememberMeAndPasswordReset = <div className={classNames("mb-4 d-flex justify-content-between flex-wrap-reverse", {"mt-2": isAda})}>
        <div className='me-4 mt-1'>
            <StyledCheckbox
                id="rememberMe"
                checked={rememberMe}
                onChange={e => setRememberMe(e.target.checked)}
                label={<p>Remember me</p>} className='mb-4'
            />
        </div>
        <PasswordResetButton email={email} isValidEmail={isValidEmail}
            setPasswordResetAttempted={setPasswordResetAttempted}/>
    </div>;

    const logInButton = <Button
        id="log-in"
        tag="input" value="Log in"
        color="solid"
        type="submit" className="mb-2" block
        onClick={attemptLogIn}
        disabled={!!user?.requesting}
    />;

    if (isPhy) {
        return <LoginFlowLayout heading="Log in with email" documentTitle="Login" headingRef={headingRef}>
            <MetaDescription description={metaDescription} />
            <Form id="login-page" name="login" onSubmit={validateAndLogIn} noValidate>
                {totpChallengePending ?
                    <TFAInput ref={subHeadingRef} rememberMe={rememberMe} />
                    :
                    <>
                        {emailPasswordInputs}
                        <div role="alert" className="text-danger text-end mb-0 h4">
                            {errorMessage}
                            {errorMessage === "Incorrect credentials provided." && <p className="small fw-normal mt-1 mb-0">
                                If you usually log in with Google or Microsoft, <Link to="/login" className="text-danger">try a different way</Link>
                            </p>}
                        </div>
                        {rememberMeAndPasswordReset}
                        {logInButton}
                        <Button color="keyline" block onClick={() => navigate("/login")}>Try a different way</Button>
                    </>
                }
            </Form>
        </LoginFlowLayout>;
    }

    return <Container id="login-page" className="my-4 mb-7">
        <MetaDescription description={metaDescription} />
        <Row>
            <Col md={{offset: 1, size: 10}} lg={{offset: 2, size: 8}} xl={{offset: 3, size: 6}}>
                <Card>
                    <CardBody>
                        <Form name="login" onSubmit={validateAndLogIn} noValidate>
                            <h1 className={classNames("h-title", {"h2 mb-4": isAda})} ref={headingRef} tabIndex={-1}>
                                Log&nbsp;in or sign&nbsp;up:
                            </h1>
                            {totpChallengePending ?
                                <TFAInput ref={subHeadingRef} rememberMe={rememberMe} />
                                :
                                <>
                                    {emailPasswordInputs}
                                    <div role="alert" className="text-danger text-end mb-0 h4">
                                        {errorMessage}
                                    </div>
                                            
                                    {rememberMeAndPasswordReset}

                                    <Row className="mb-4">
                                        <Col sm={6}>
                                            {logInButton}
                                        </Col>
                                        <Col sm={6}>
                                            <Button id="sign-up" color="keyline" className="mb-2" onClick={signUp} block>
                                                Sign up
                                            </Button>
                                        </Col>
                                    </Row>

                                    {siteSpecific(<div className="section-divider"/>, <hr className="text-center mb-4"/>)}
                                    <div className={classNames("text-start mb-3", siteSpecific("h4", "h3"))}>Log in with:</div>
                                    <div className="d-flex flex-column gap-2">
                                        {isAda && <RaspberryPiSignInButton/>}
                                        <GoogleSignInButton/>
                                        <MicrosoftSignInButton/>
                                        {isPhy && <SSOHelpLink />}
                                    </div>
                                </>
                            }
                        </Form>
                    </CardBody>
                </Card>
            </Col>
        </Row>
    </Container>;
};
