import {http, HttpResponse} from "msw";
import {screen, waitFor} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {API_PATH, isPhy} from "../../app/services";
import {mockUserPreferences} from "../../mocks/data";
import {renderTestEnvironment} from "../testUtils";
import {UserRole} from "../../IsaacApiTypes";

// No Ada homepage tests for now, but Jest complains about having no tests in a file, so include this test for Ada but skip it
(isPhy ? describe : describe.skip)("Homepage dashboard", () => {
    const renderDashboard = async (role: UserRole) => {
        let preferences = mockUserPreferences;
        const updateUser = jest.fn(async ({request}) => {
            const body = await request.json() as {userPreferences: typeof mockUserPreferences};
            preferences = body.userPreferences;
            return new HttpResponse(null, {status: 200});
        });
        await renderTestEnvironment({
            role,
            extraEndpoints: [
                http.get(API_PATH + "/users/user_preferences", () => HttpResponse.json(preferences)),
                http.post(API_PATH + "/users", updateUser),
            ],
        });
        return {updateUser, getPreferences: () => preferences};
    };

    const findRevisionModeToggle = () => screen.findByRole("switch", {name: "Revision mode"});

    it("saves revision mode immediately when toggled", async () => {
        const {updateUser, getPreferences} = await renderDashboard("STUDENT");

        // Check that revision mode starts on, as set in the mock preferences
        const toggle = await findRevisionModeToggle();
        await waitFor(() => expect(toggle).toBeChecked());

        // Turn revision mode off
        await userEvent.click(toggle);

        // Check that the toggle shows the updated setting
        await waitFor(() => expect(toggle).not.toBeChecked());

        // Check that the change was saved
        await waitFor(() => expect(updateUser).toHaveBeenCalledTimes(1));
        expect(getPreferences().DISPLAY_SETTING).toEqual({...mockUserPreferences.DISPLAY_SETTING, HIDE_QUESTION_ATTEMPTS: false});
    });
});
