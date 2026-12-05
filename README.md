# Reverse Designer

Photograph any garment from your closet, whether it needs a repair or you want to change its fit or style. Compare repair and redesign options, then follow a step-by-step DIY guide or find a New York City fashion creator who can help.

## Core experience

1. Capture the garment and add close-ups or a care label as needed.
2. Compare options by difficulty, time, tools, and materials.
3. Preview the selected option, then choose a DIY guide or creator matching.

Creator recommendations consider the skills the project requires, experience with the material, location, and hourly rate.

## Run the prototype

Run `python3 server.py` and open `http://localhost:3000`. Capture or upload a front and back photo, then follow the analysis, ideas, guide, and designer flow.

Set `OPENAI_API_KEY` in the server environment to enable photo analysis, contextual chat, and generated concept previews. Optional overrides are `OPENAI_TEXT_MODEL` and `OPENAI_IMAGE_MODEL`. Without a key the app shows labeled demo analysis and ideas. Designer profiles and proposals are simulated and do not contact anyone.

Sample garment and profile photography via [Unsplash](https://unsplash.com/).
