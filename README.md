# Reverse Designer

Photograph any garment from your closet, whether it needs a repair or you want to change its fit or style. Compare repair and redesign options, then follow a step-by-step DIY guide or find a New York City fashion creator who can help.

## Core experience

1. Capture the garment and add close-ups or a care label as needed.
2. Compare options by difficulty, time, tools, and materials.
3. Preview the selected option, then choose a DIY guide or creator matching.

Creator recommendations consider the skills the project requires, experience with the material, location, and hourly rate.

## Run the prototype

Run `python3 -m http.server 3000 --directory public` and open `http://localhost:3000`.

Choose **Torn jeans** to explore repairs or **Intact shirt** to explore fit and style changes. Each option leads to a DIY guide and a list of fictional NYC creators filtered by technique. Photo previews stay in the browser. The prototype uses preset scenarios and has no OpenAI API dependency.

Sample garment photography via [Unsplash](https://unsplash.com/).
