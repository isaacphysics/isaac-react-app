import React, { useMemo, useRef, useState } from 'react';
import { selectors, useAppDispatch, useAppSelector, useLazyGetTokenOwnerQuery, useUpdateCurrentMutation } from '../../state';
import { DashboardStreakGauge } from './views/StreakGauge';
import { Badge, Button, Card, Col, Input, InputGroup, Row, UncontrolledTooltip } from 'reactstrap';
import { Link } from 'react-router-dom';
import { getAllSortedWorkToDo, isAssignment, isDefined, isLoggedIn, isOverdue, isQuiz, isTutorOrAbove, PATHS, useDeviceSize } from '../../services';
import { AssignmentDTO, IAssignmentLike, QuizAssignmentDTO } from '../../../IsaacApiTypes';
import { Spacer } from './Spacer';
import classNames from 'classnames';
import { AppGroup, UserSnapshot } from '../../../IsaacAppTypes';
import { authenticateWithTokenAfterPrompt } from './panels/TeacherConnections';
import { getFriendlyDaysUntil } from './DateString';
import { FeatureFlag, useFeatureFlag } from '../../services/featureFlag';
import StyledToggle from './inputs/StyledToggle';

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

const GroupJoinPanel = () => {
    const user = useAppSelector(selectors.user.orNull);
    const dispatch = useAppDispatch();
    const [getTokenOwner] = useLazyGetTokenOwnerQuery();
    const [authenticationToken, setAuthenticationToken] = useState<string | null>();

    function processToken(event: React.FormEvent<HTMLFormElement | HTMLButtonElement | HTMLInputElement>) {
        if (event) {event.preventDefault(); event.stopPropagation();}
        if (user && user.loggedIn && user.id && isDefined(authenticationToken)) {
            authenticateWithTokenAfterPrompt(user.id, authenticationToken, dispatch, getTokenOwner);
        }
    }

    return <div className='w-100 dashboard-panel'>
        <h2 className="panel-title">Join a group</h2>
        Enter the code given by your teacher to create a teacher connection and join a group.
        <InputGroup className="my-4 separate-input-group">
            <Input
                type="text" placeholder="Enter code"
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setAuthenticationToken(e.target.value)}
                onKeyDown={(e) => {if (e.key === 'Enter') {
                    e.preventDefault();
                }}}
            />
            <Button onClick={processToken} color="solid">
                Connect
            </Button>
        </InputGroup>
        <Spacer/>
        <Link to="/account#teacherconnections" className="panel-link">
            See my existing groups
        </Link>
    </div>;
};

interface DashboardStreakPanelProps {
    streakRecord: UserSnapshot | undefined;
}

const DashboardStreakPanel = ({ streakRecord }: DashboardStreakPanelProps) => {

    const streaksTooltip = useRef(null);
    const tooltip = <UncontrolledTooltip placement="bottom" autohide={false} target={streaksTooltip}>
        The weekly streak indicates the number of consecutive weeks you have been active on Isaac.<br/><br/>
        Answer at least ten question parts correctly per week to fill up your weekly progress bar and increase your streak!
    </UncontrolledTooltip>;

    const remainingToAnswer = 10 - (streakRecord?.weeklyStreakRecord?.currentActivity || 0);
    const streakLength = (streakRecord?.weeklyStreakRecord?.currentStreak || 0);
    const inStreakFreezeRange = new Date(1766361600000) <= new Date() && new Date() <= new Date(1767571200000);

    return <div className='w-100 dashboard-panel'>
        <h2 className="panel-title">Build your weekly streak</h2>
        <div className={"streak-panel-gauge align-self-center text-center mb-3"}>
            <DashboardStreakGauge streakRecord={streakRecord}/>
        </div>
        <div className="streak-text mb-2">
            {streakLength >= 1 && inStreakFreezeRange
                ? "Enjoy your festive two week streak freeze from 22nd Dec to 4th Jan!"
                : remainingToAnswer <= 0
                    ? `You've maintained your streak for this week!`
                    : `Only ${remainingToAnswer} more question parts to answer correctly this week!`

            }
        </div>
        <Spacer/>
        <Button className="d-flex align-items-center p-0 gap-2 panel-link mt-2" color="link" size="sm" innerRef={streaksTooltip}>
            <i className="icon icon-info icon-color-grey"/> What is this?
        </Button>
        {tooltip}
    </div>;
};

interface AssignmentCardProps {
    assignment: IAssignmentLike;
    isTeacherDashboard?: boolean;
    groups?: AppGroup[] | undefined;
}

export const AssignmentCard = (props: AssignmentCardProps) => {
    const { assignment, isTeacherDashboard, groups } = props;
    const dueDate = assignment.dueDate ? new Date(assignment.dueDate) : undefined;

    const isAssignmentsV2Link = useFeatureFlag(FeatureFlag.ASSIGNMENTS_V2);

    // QuizAssignmentDTOs don't have group names
    const groupIdToName = useMemo<{[id: number]: string | undefined}>(() => groups?.reduce((acc, group) => group?.id ? {...acc, [group.id]: group.groupName} : acc, {} as {[id: number]: string | undefined}) ?? {}, [groups]);

    const groupName = isQuiz(assignment) 
        ? groupIdToName[assignment.groupId as number]
        : isAssignment(assignment) 
            ? assignment.groupName
            : "";

    const link = isQuiz(assignment)
        ? (isTeacherDashboard 
            ? `${PATHS.TEST}/${assignment.id}/feedback` 
            : `${PATHS.TEST}/${assignment.id}`
        ) : isAssignment(assignment) 
            ? (isTeacherDashboard
                ? `${PATHS.ASSIGNMENT_PROGRESS}/${assignment.id}`
                : (isAssignmentsV2Link ? `/assignment/${assignment.id}/view` : `${PATHS.GAMEBOARD}#${assignment.gameboardId}`)
            )
            : "";

    const title = isQuiz(assignment)
        ? assignment.quizSummary?.title
        : isAssignment(assignment)
            ? assignment.gameboard?.title
            : "";

    const icon = isQuiz(assignment)
        ? "icon icon-tests"
        : isAssignment(assignment)
            ? "icon icon-question-deck"
            : "";

    return <Link to={link} className="w-100">
        <Card className="assignment-card px-3 d-flex flex-column h-100">
            <div className="assignment-card-title">
                <i className={`${icon} icon-inline me-2`}/>
                {title}
            </div>
            <Spacer/>
            <div className="d-flex text-nowrap">
                {dueDate && (isOverdue(assignment) ? <span className="overdue me-3">Overdue</span> : <span className="me-3">Due {getFriendlyDaysUntil(dueDate)}</span>)}
                <span className="group-name">{groupName}</span>
            </div>
        </Card>
    </Link>;
};

interface CurrentWorkPanelProps {
    assignments: AssignmentDTO[] | undefined;
    quizAssignments: QuizAssignmentDTO[] | undefined;
    groups: AppGroup[] | undefined;
}

const CurrentWorkPanel = ({assignments, quizAssignments, groups}: CurrentWorkPanelProps) => {
    if (!isDefined(assignments) || !isDefined(quizAssignments)) {
        return <div className="dashboard-panel"/>;
    }

    const {all: toDo} = getAllSortedWorkToDo(assignments, quizAssignments, 2);

    return <div className='w-100 dashboard-panel'>
        <h2 className="panel-title">Complete current work</h2>
        {toDo.length === 0 
            ? <div className="mt-3 mt-lg-0 mt-xl-3 text-center">
                <span className="mb-2 row d-flex justify-content-center">You have no active assignments.</span>
                <Link to="/assignments" className="d-inline panel-link">
                    View older assignments.
                </Link>
            </div> 
            : <>
                <span className="mb-2">You have assignments that are active or due soon:</span>
                <div className="row overflow-y-auto pt-1 mt-n1">
                    {toDo.map((assignment: IAssignmentLike) => <div key={assignment.id} className="d-flex col-12 col-lg-6 col-xl-12 mb-3">
                        <AssignmentCard assignment={assignment} groups={groups}/>
                    </div>)}
                </div>
                <Spacer/>
                <div className="d-flex align-items-center">
                    <Link to="/assignments" className="d-inline panel-link">
                        See all assignments
                    </Link>
                    <Link to="/tests" className="d-inline panel-link ms-auto ms-lg-7 ms-xl-auto">
                        See all tests
                    </Link>
                </div>
            </>}
    </div>;
};

interface MyIsaacPanelProps {
    assignmentsCount: number;
    quizzesCount: number;
};

const MyIsaacPanel = ({assignmentsCount, quizzesCount}: MyIsaacPanelProps) => {
    return <div className='w-100 dashboard-panel'>
        <h2 className="panel-title">More in My Isaac</h2>
        <div className="d-flex flex-column">
            <Link to={PATHS.MY_GAMEBOARDS} className="panel-my-isaac-link">
                My saved decks
            </Link>
            <Link to="/assignments" className="panel-my-isaac-link">
                My assignments
                {assignmentsCount > 0 && <Badge className="rounded-pill ms-2">{assignmentsCount > 99 ? "99+" : assignmentsCount}</Badge>}
            </Link>
            <Link to="/progress" className="panel-my-isaac-link">
                My progress
            </Link>
            <Link to="/tests" className="panel-my-isaac-link">
                My tests
                {quizzesCount > 0 && <Badge className="rounded-pill ms-2">{quizzesCount > 99 ? "99+" : quizzesCount}</Badge>}
            </Link>
            <div className="section-divider"/>
            <Link to="/account" className="panel-my-isaac-link">
                My account
            </Link>
        </div>
    </div>; 
};

interface StudentDashboardProps {
    assignments: AssignmentDTO[] | undefined;
    quizAssignments: QuizAssignmentDTO[] | undefined;
    streakRecord: UserSnapshot | undefined;
    groups: AppGroup[] | undefined;
    isTeacher?: boolean;
}

export const StudentDashboard = ({assignments, quizAssignments, streakRecord, groups, isTeacher}: StudentDashboardProps) => {
    const deviceSize = useDeviceSize();
    const user = useAppSelector(selectors.user.orNull);
    const nameToDisplay = isLoggedIn(user) && !isTutorOrAbove(user) && user.givenName;

    const {all: _, assignmentsCount, quizzesCount} = getAllSortedWorkToDo(assignments, quizAssignments);

    return <div className={classNames("dashboard w-100", {"dashboard-outer": !isTutorOrAbove(user)})}>
        <div className="d-flex flex-wrap">
            {nameToDisplay && <h1 className="text-wrap h3">Welcome back, {nameToDisplay}!</h1>}
            {!isTeacher && <div className="ms-auto d-flex flex-wrap gap-3">
                <span className="text-center">
                    <RevisionModeToggle />
                </span>
            </div>
            }
        </div>
        {deviceSize === "lg"
            ? <>
                <Row>
                    <Col className="mt-4">
                        <CurrentWorkPanel assignments={assignments} quizAssignments={quizAssignments} groups={groups} />
                    </Col>
                </Row>
                <Row className="row-cols-3">
                    <Col className="mt-4 panel-streak">
                        <DashboardStreakPanel streakRecord={streakRecord} />
                    </Col>
                    <Col className="mt-4">
                        <GroupJoinPanel />
                    </Col>
                    <Col className="mt-4">
                        <MyIsaacPanel assignmentsCount={assignmentsCount} quizzesCount={quizzesCount} />
                    </Col>
                </Row></>
            : <>
                <Row className="row-cols-1 row-cols-sm-2 row-cols-xl-4">
                    <Col className="mt-4 col-xl-4">
                        <CurrentWorkPanel assignments={assignments} quizAssignments={quizAssignments} groups={groups} />
                    </Col>
                    <Col className="mt-4 col-xl-2 panel-streak">
                        <DashboardStreakPanel streakRecord={streakRecord} />
                    </Col>
                    <Col className="mt-4 col-sm-7 col-xl-3">
                        <GroupJoinPanel />
                    </Col>
                    <Col className="mt-4 col-sm-5 col-xl-3">
                        <MyIsaacPanel assignmentsCount={assignmentsCount} quizzesCount={quizzesCount} />
                    </Col>
                </Row></>
        }
    </div>;
};
