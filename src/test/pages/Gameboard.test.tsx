import { screen } from "@testing-library/react";
import { DOCUMENT_TYPE, GATED_PROGRESSION_TAG, PATHS } from "../../app/services";
import { renderTestEnvironment, setUrl } from "../testUtils";
import { buildFunctionHandler } from "../../mocks/handlers";
import { CompletionState, GameboardDTO, GameboardItem } from "../../IsaacApiTypes";

const gatedPage = (title: string, state: CompletionState): GameboardItem => ({
    id: title.toLowerCase().replace(" ", "_"), title, contentType: DOCUMENT_TYPE.QUESTION, tags: [GATED_PROGRESSION_TAG], state
});

const gatedQuiz: GameboardDTO = {
    id: "gated_quiz",
    title: "Gated quiz",
    contents: [
        gatedPage("Intro", CompletionState.ALL_CORRECT),
        gatedPage("Level 1", CompletionState.IN_PROGRESS),
        gatedPage("Level 2", CompletionState.NOT_ATTEMPTED),
    ]
};

const renderGatedQuiz = async (role: "STUDENT" | "TEACHER") => {
    await renderTestEnvironment({role, extraEndpoints: [buildFunctionHandler("/gameboards/gated_quiz", [], () => gatedQuiz)]});
    await setUrl({pathname: PATHS.GAMEBOARD, hash: "#gated_quiz"});
    await screen.findByRole("link", {name: /Intro/});
};

describe("Gameboard", () => {
    it("locks the gated pages after the first one that isn't finished", async () => {
        await renderGatedQuiz("STUDENT");

        expect(screen.getByRole("link", {name: /Level 1/})).toHaveAttribute("href", "/questions/level_1?board=gated_quiz");
        expect(screen.queryByRole("link", {name: /Level 2/})).toBeNull();
        expect(screen.getByText("Level 2").closest("[data-testid='list-view-item']")).toHaveClass("disabled");
    });

    it("doesn't lock anything for teachers", async () => {
        await renderGatedQuiz("TEACHER");

        expect(screen.getByRole("link", {name: /Level 2/})).toBeInTheDocument();
    });
});
