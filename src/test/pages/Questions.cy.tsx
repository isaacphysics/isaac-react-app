import React from "react";
import { Question } from "../../app/components/pages/Question";
import { mockRegressionTestQuestionParts, mockUser } from "../../mocks/data";
import { isAda } from "../../app/services";

// Using the whole page has proven repeatedly flaky. It would be much quicker to test with this approach rather than the latter,
// but the current inconsistency is simply causing too many problems.
it.skip('Question types\' regression test page should have no visual regressions', () => {

    // the API request for the question is mocked in src/mocks/handlers.ts

    cy.mountWithStoreAndRouter(<Question questionIdOverride="_regression_test_"/>, ["/questions/_regression_test_"]);

    cy.get('[data-testid="loading"]').should('not.exist');

    // open all accordions (that weren't already open)
    cy.get('.isaac-accordion > button.accordion-header:not(.active)').each(($el) => {
        cy.wrap($el).scrollIntoView();
        cy.wrap($el).click({scrollBehavior: false});
    });

    cy.matchImage();
});

for (const part of mockRegressionTestQuestionParts) {

    const type = part.children?.[0]?.type ?? "unknown";

    it(`Question type ${type} should have no visual regression`, () => {
        cy.mountWithStoreAndRouter(<Question questionIdOverride={part.id}/>, [`/questions/${part.id}`]);

        cy.get('[data-testid="loading"]').should('not.exist');

        cy.wait(500);

        cy.matchImage();
    });
}

if (isAda) {
    it('Gated pages unlock sections one at a time as each is completed', () => {
        // the gated page and its answers are mocked in src/mocks/handlers.ts. Teachers aren't gated, so use a student.
        cy.mountWithStoreAndRouter(<Question questionIdOverride="_mock_gated_page_"/>, ["/questions/_mock_gated_page_"], undefined, {...mockUser, role: "STUDENT"});

        cy.get('[data-testid="loading"]').should('not.exist');
        cy.get('.isaac-accordion').should('have.length', 5);

        cy.get('.isaac-accordion').eq(0).should('contain.text', 'To do');
        cy.get('.isaac-accordion').eq(1).should('contain.text', 'Locked');
        cy.get('.isaac-accordion').eq(4).should('contain.text', 'Locked');

        cy.get('.isaac-accordion').eq(0).contains('label', 'I have completed this section').click();

        cy.get('.isaac-accordion').eq(0).should('contain.text', 'Complete');
        cy.get('.isaac-accordion').eq(1).should('contain.text', 'To do');
        cy.get('.isaac-accordion').eq(1).find('button.accordion-header').should('not.have.class', 'de-emphasised');
        cy.get('.isaac-accordion').eq(2).should('contain.text', 'Locked');
    });
}
