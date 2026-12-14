import React from 'react';
import { UncontrolledTooltip } from 'reactstrap';
import { selectors, useAppSelector, useUpdateCurrentMutation } from '../../state';
import { extractTeacherName, isLoggedIn, isTutor, isTutorOrAbove } from '../../services';
import StyledToggle from './inputs/StyledToggle';

export type DashboardView = "teacher" | "student";

export const RevisionModeToggle = () => {
    const user = useAppSelector(selectors.user.orNull);
    const userPreferences = useAppSelector(selectors.user.preferences);
    const [updateCurrentUser] = useUpdateCurrentMutation();

    return <>
        <div className="d-flex align-items-center justify-content-center">
            <span id="revision-mode-label">Revision mode</span>
            <i id="question-attempts-help" aria-hidden="true" className="icon icon-info icon-inline ms-1" />
            <UncontrolledTooltip placement="top" target="question-attempts-help">
                When set to on, your previous answers are hidden. This can be helpful when revising a topic.
            </UncontrolledTooltip>
        </div>
        <StyledToggle
            role="switch"
            aria-labelledby="revision-mode-label"
            checked={userPreferences?.DISPLAY_SETTING?.HIDE_QUESTION_ATTEMPTS ?? false}
            falseLabel="Off"
            trueLabel="On"
            onChange={event => {
                if (!user?.loggedIn) return;
                void updateCurrentUser({
                    currentUser: user,
                    updatedUser: {...user, password: null},
                    userPreferences: {
                        ...(userPreferences ?? {}),
                        DISPLAY_SETTING: {
                            ...(userPreferences?.DISPLAY_SETTING ?? {}),
                            HIDE_QUESTION_ATTEMPTS: event.currentTarget.checked
                        }
                    },
                    registeredUserContexts: undefined,
                    passwordCurrent: null,
                    redirect: false
                });
            }}
        />
    </>;
};

interface DashboardViewToggleProps {
    dashboardView: DashboardView | undefined;
    setDashboardView: React.Dispatch<React.SetStateAction<DashboardView | undefined>>;
}

const DashboardViewToggle = ({ dashboardView, setDashboardView }: DashboardViewToggleProps) => {
    const user = useAppSelector(selectors.user.orNull);

    return <>
        <div id="dashboard-view-label">Dashboard view</div>
        <StyledToggle
            aria-labelledby="dashboard-view-label"
            checked={dashboardView === "student"}
            falseLabel={isTutor(user) ? "Tutor" : "Teacher"}
            trueLabel="Student"
            onChange={() => setDashboardView(view => view === "teacher" ? "student" : "teacher")}
        />
    </>;
};

type DashboardHeaderProps = Partial<DashboardViewToggleProps>;

export const DashboardHeader = ({ dashboardView, setDashboardView }: DashboardHeaderProps) => {
    const user = useAppSelector(selectors.user.orNull);

    const nameToDisplay = isLoggedIn(user)
        ? (isTutorOrAbove(user) ? extractTeacherName(user) : user.givenName)
        : undefined;

    return <div className="d-flex flex-wrap">
        {nameToDisplay && <h1 className="text-wrap h3">Welcome back, {nameToDisplay}!</h1>}
        <div className="ms-auto d-flex flex-wrap gap-3">
            <span className="text-center">
                <RevisionModeToggle />
            </span>
            {isTutorOrAbove(user) && setDashboardView && <span className="text-center">
                <DashboardViewToggle dashboardView={dashboardView} setDashboardView={setDashboardView} />
            </span>}
        </div>
    </div>;
};
