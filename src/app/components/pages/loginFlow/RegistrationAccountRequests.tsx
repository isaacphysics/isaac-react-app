import React from "react";
import {Button} from "reactstrap";
import {Link, useLocation, useNavigate} from "react-router-dom";
import {KEY, persistence, SITE_TITLE} from "../../../services";
import {continueToAfterAuthPath, selectors, useAppSelector} from "../../../state";
import {LoginFlowLayout} from "./LoginFlowLayout";

const useFinishRegistration = () => {
    const user = useAppSelector(selectors.user.orNull);
    return () => {
        persistence.session.remove(KEY.FIRST_LOGIN);
        continueToAfterAuthPath(user);
    };
};

export const RegistrationTutorInfo = () => {
    const finish = useFinishRegistration();

    return <LoginFlowLayout
        heading="Parent / tutor info"
        hideHelpLink
        actions={<Button color="solid" block onClick={finish}>Go home</Button>}
    >
        <p>You&apos;ve successfully created an account, and we&apos;ve received your request for a <strong>parent / tutor</strong> account.</p>
        <p>
            Once your request is approved, you&apos;ll have access to managing groups, setting assignments, and viewing the
            progress of any learners in those groups. You should hear back from us via email within a working week.
        </p>
        <p>
            If you are a teacher at a school, you can access additional features
            by <Link to="/teacher_account_request">requesting a teacher account</Link> instead.
        </p>
    </LoginFlowLayout>;
};

export const RegistrationTeacherSubmitted = () => {
    const finish = useFinishRegistration();
    const navigate = useNavigate();
    const location = useLocation();
    const requestFailed = !!(location.state as {teacherRequestFailed?: boolean} | null)?.teacherRequestFailed;

    if (requestFailed) {
        return <LoginFlowLayout
            heading="Account created"
            hideHelpLink
            actions={<>
                <Button color="solid" block onClick={() => navigate("/teacher_account_request")}>Request a teacher account</Button>
                <Button color="keyline" block onClick={finish}>Go home</Button>
            </>}
        >
            <div role="alert" className="text-danger">
                <p className="fw-bold mb-1">We couldn&apos;t send your teacher account request.</p>
                <p>Your account has been created but we were unable to submit a teacher upgrade request. Please try again.</p>
            </div>
            <p>
                In the meantime, you can explore {SITE_TITLE} with your account but you will be unable to access
                teacher features until your account is upgraded.
            </p>
        </LoginFlowLayout>;
    }

    return <LoginFlowLayout
        heading="Teacher request submitted!"
        illustration="success"
        hideHelpLink
        actions={<Button color="solid" block onClick={finish}>Go home</Button>}
    >
        <p>
            You should hear back from us via email within a working week. In the meantime, you can explore {SITE_TITLE} 
            with your account but you will be unable to access teacher features until your account is upgraded.
        </p>
    </LoginFlowLayout>;
};
