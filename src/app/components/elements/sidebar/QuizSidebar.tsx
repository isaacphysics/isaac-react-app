import React from "react";
import { useLocation } from "react-router";
import { Row, Col } from "reactstrap";
import { DetailedQuizSummaryDTO, IsaacQuizDTO } from "../../../../IsaacApiTypes";
import { useDeviceSize, TAG_ID, isDefined, below, isPhy, stageLabelMap } from "../../../services";
import { StyledTabPicker } from "../inputs/StyledTabPicker";
import { ContentSidebar } from "../layout/SidebarLayout";
import { SectionProgress, QuizRubricButton } from "../quiz/QuizContentsComponent";
import { tags as tagsService } from "../../../services";
import { Pill, KeyItem } from "./SidebarElements";
import { useTranslation } from "react-i18next";

export interface QuizSidebarProps {
    quiz: IsaacQuizDTO | DetailedQuizSummaryDTO;
    totalSections: number;
    currentSection?: number;
    sectionStates: SectionProgress[];
    sectionTitles: string[];
}

export const QuizSidebar = (props: QuizSidebarProps) => {
    const { quiz, totalSections, currentSection, sectionStates, sectionTitles } = props;
    const deviceSize = useDeviceSize();
    const location = useLocation();

    const rubricPath = location.pathname.split(new RegExp(/\/page\/\d+/))[0]; // i.e. "/test/{view|preview|attempt|assignment}/{id}(/feedback)?".
    const hasSections = totalSections > 0;
    const stages = [...new Set(quiz.audience?.flatMap(a => a.stage ?? []).filter(isDefined))];
    const subjects = tagsService.getSubjectTags(quiz.tags as TAG_ID[]);
    const topics = tagsService.getTopicTags(quiz.tags as TAG_ID[]);
    const fields = tagsService.getFieldTags(quiz.tags as TAG_ID[]);
    const topicsAndFields = (topics.length + fields.length) > 0 ? [...topics, ...fields] : [{id: 'na', title: "N/A", alias: undefined}];

    const progressIcon = (section: number) => {
        return sectionStates[section] === SectionProgress.COMPLETED ? "icon icon-raw icon-correct"
            : sectionStates[section] === SectionProgress.STARTED ? "icon icon-raw icon-in-progress"
                : "icon icon-raw icon-not-started";
    };

    const SidebarContents = () => {
        const { t } = useTranslation();
        return <ContentSidebar buttonTitle={hasSections ? t("teaching:tests.sidebar.sectionsButton") : t("common:button.details")}>
            <div className="section-divider"/>
            <h3 className="mb-3 h5">{t("common:title.test")}</h3>
            {stages.length > 0 && <span className="mb-2">
                Stage{stages.length > 1 && "s"}: {stages.map(s => stageLabelMap[s]).join(", ")}
            </span>}
            <div className="mb-2">
                Subject{subjects?.length > 1 && "s"}:
                <ul className="d-inline ms-1">{subjects.map(s => <li className="d-inline" key={s.id}><Pill title={s.title} theme={s.id}/></li>)}</ul>
            </div>
            <div className="mb-2">
                Topic{topicsAndFields?.length > 1 && "s"}:
                <ul className="d-inline ms-1">{topicsAndFields.map(e => <li className="d-inline" key={e.id}><Pill title={e.alias ?? e.title} theme="neutral"/></li>)}</ul>
            </div>

            {hasSections && <>
                <div className="section-divider"/>
                <h3 className="mb-3 h5">Section(s)</h3>
                <ul>
                    <li>
                        <StyledTabPicker type="link" checkboxTitle={t("common:title.overview")} checked={!isDefined(currentSection)} to={rubricPath} />
                    </li>
                    {Array.from({length: totalSections}, (_, i) => i).map(section =>
                        <li key={section}>
                            <StyledTabPicker 
                                key={section} type="link" checkboxTitle={sectionTitles[section]} checked={currentSection === section+1} 
                                to={`${rubricPath}/page/${section+1}`}
                                suffix={{icon: progressIcon(section), info: sectionStates[section]}}
                            />
                        </li>)}
                </ul>

                <div className="section-divider"/>

                <div className="d-flex flex-column sidebar-key">
                    {t("common:label.key")}
                    <ul>
                        <KeyItem icon="not-started" text={t("teaching:tests.sidebar.statusNotStarted")}/>
                        <KeyItem icon="in-progress" text={t("teaching:tests.sidebar.statusInProgress")}/>
                        <KeyItem icon="correct" text={t("teaching:tests.sidebar.statusCompleted")}/>
                    </ul>
                </div>
            </>}

        </ContentSidebar>;
    };

    return <>
        {below["md"](deviceSize) && isPhy && currentSection ?
            <Row className="d-flex align-items-center">
                <Col>
                    <SidebarContents/>
                </Col>
                <Col className="d-flex justify-content-end">
                    <QuizRubricButton rubric={quiz.rubric}/>
                </Col>
            </Row> :
            <SidebarContents/>
        }
    </>;
};
