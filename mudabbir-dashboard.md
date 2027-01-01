# Mudabbir Dashboard

## Project

- Name: Mudabbir Dashboard
- Description: Arabic finance dashboard using CSS Grid.
- Design URL: https://mudabbir.vercel.app/
- Assets URL: https://tinyurl.com/task5-images
- GitHub URL: Not provided
- Live URL: Not provided
- Deadline: TBD
- Estimated total: 25.5 hours

## Tasks

### Task 0: Project Setup

- Priority: high
- Estimate: 1
- Due date: 2027-01-02
- Status: todo
- Tags: frontend, setup
- Description: Prepare the project files and foundations.

#### Checklist

- [ ] Create `css` and `images` folders and an `index.html` file.
- [ ] Set `<html lang="ar" dir="rtl">`.
- [ ] Load images, icons, and the font.
- [ ] Add a CSS reset and color and spacing variables.
- [ ] Create a GitHub repository and make the first commit.

### Task 1: Layout Grid

- Priority: high
- Estimate: 2
- Due date: 2027-01-02
- Status: todo
- Tags: frontend, grid
- Description: Build the overall sidebar and main-content layout, and arrange the content sections using `grid-template-areas`.

#### Checklist

- [ ] Add `aside` and `main` elements.
- [ ] Add an empty section for each dashboard area.
- [ ] Define the grid area names.
- [ ] Check section order at each size against the live demo.

### Task 2: Sidebar

- Priority: high
- Estimate: 2
- Due date: 2027-01-02
- Status: todo
- Tags: frontend
- Description: Build the logo, navigation links, and quick actions. Support both the full sidebar and an icons-only version.

#### Checklist

- [ ] Add the logo and title.
- [ ] Add five links with an active state.
- [ ] Add four quick actions with their colors.
- [ ] Keep it fixed with internal scrolling.
- [ ] Add hover styling.

### Task 3: Header

- Priority: high
- Estimate: 1.5
- Due date: 2027-01-03
- Status: todo
- Tags: frontend
- Description: Use Flexbox to arrange the logo and online status on one side, with search, notifications, and profile on the other.

#### Checklist

- [ ] Add the logo and subtitle.
- [ ] Add an "Online" badge.
- [ ] Add search and notification buttons, including a notification count.
- [ ] Add the user card.

### Task 4: Stats Cards

- Priority: high
- Estimate: 1
- Due date: 2027-01-03
- Status: todo
- Tags: frontend, grid
- Description: Add three cards for balance, income, and expenses.

#### Checklist

- [ ] Create a three-column grid.
- [ ] Build one card, then reuse it for the other statistics.
- [ ] Use green for increases and red for decreases, with an arrow.

### Task 5: Recent Activities

- Priority: medium
- Estimate: 1.5
- Due date: 2027-01-03
- Status: todo
- Tags: frontend
- Description: Show two activities with different colors and a link to view all activities.

#### Checklist

- [ ] Add an icon, title, description, and time.
- [ ] Add a colored right border.
- [ ] Add a category label such as account or card.
- [ ] Add a "View all activities (23)" link.

### Task 6: Transactions Table

- Priority: medium
- Estimate: 2.5
- Due date: 2027-01-04
- Status: todo
- Tags: frontend, table
- Description: Build a five-column table for transaction, category, date, status, and amount.

#### Checklist

- [ ] Use a `table` with `thead` and `tbody`.
- [ ] Add nine transactions.
- [ ] Add an image or icon for each row.
- [ ] Add category and status badges, including completed and pending states.
- [ ] Style the amounts.
- [ ] Allow horizontal scrolling on small screens.

### Task 7: Monthly Bills

- Priority: medium
- Estimate: 1.5
- Due date: 2027-01-04
- Status: todo
- Tags: frontend, grid
- Description: Show the total amount above a 2-by-2 grid of bills.

#### Checklist

- [ ] Add the title and a "View all" link.
- [ ] Show the total, 1920.
- [ ] Add internet, electricity, phone, and Netflix bills.
- [ ] Color-code due dates.

### Task 8: Budget Overview

- Priority: medium
- Estimate: 2
- Due date: 2027-01-05
- Status: todo
- Tags: frontend
- Description: Show a total budget card followed by four categories with progress bars.

#### Checklist

- [ ] Add the total and remaining amounts.
- [ ] Add entertainment, bills, personal care, and household supplies.
- [ ] Add an icon and badge for each category.
- [ ] Add a progress bar colored for each category.

### Task 9: Income vs Expenses Chart

- Priority: medium
- Estimate: 1.5
- Due date: 2027-01-05
- Status: todo
- Tags: frontend
- Description: Build a bar chart using HTML and CSS only.

#### Checklist

- [ ] Add the title and color legend.
- [ ] Show four weeks, with two bars per week.
- [ ] Set bar heights as percentages.

### Task 10: Account Summary

- Priority: low
- Estimate: 1
- Due date: 2027-01-05
- Status: todo
- Tags: frontend
- Description: Show three accounts using the same card design.

#### Checklist

- [ ] Add a checking account.
- [ ] Add a savings account.
- [ ] Add a credit card and show its balance in red.

### Task 11: Payment Methods

- Priority: high
- Estimate: 2
- Due date: 2027-01-06
- Status: todo
- Tags: frontend
- Description: Show Visa, Mastercard, and PayPal. Build one card, then vary its colors and data for the others.

#### Checklist

- [ ] Add the logo and chip.
- [ ] Add the card number, cardholder, and expiration date.
- [ ] Add a "Primary" badge.
- [ ] Add PayPal details.

### Task 12: Card Flip (Bonus)

- Priority: low
- Estimate: 1.5
- Due date: 2027-01-06
- Status: todo
- Tags: frontend, animation, bonus
- Description: Flip the card to show its back.

#### Checklist

- [ ] Add a container with `perspective`.
- [ ] Layer the front and back faces.
- [ ] Set `backface-visibility: hidden`.
- [ ] Add a `rotateY(180deg)` transition.
- [ ] Add the stripe, signature, and CVV to the back.
- [ ] Support touch and keyboard use with `tabindex="0"` and `:focus-within`.

### Task 13: Responsive

- Priority: high
- Estimate: 3
- Due date: 2027-01-07
- Status: todo
- Tags: frontend, responsive
- Description: Inspect the live demo in DevTools and identify its breakpoints.

#### Checklist

- [ ] Large desktop: show the full sidebar.
- [ ] Around 1279px: show the sidebar as icons only.
- [ ] Around 763px: hide the sidebar and use one column.
- [ ] Around 635px: wrap the header and hide the profile name.
- [ ] Match section order at each size.
- [ ] Prevent horizontal page scrolling.

### Task 14: Review & Deploy

- Priority: high
- Estimate: 1.5
- Due date: 2027-01-08
- Status: todo
- Tags: review, deploy

#### Checklist

- [ ] Compare each section with the design.
- [ ] Check the browser console for errors.
- [ ] Add `alt` text to images.
- [ ] Review spelling. The design says "جنية"; the correct spelling is "جنيه".
- [ ] Add a README.
- [ ] Deploy to Vercel or GitHub Pages.

## Snippets

### Layout and Card Flip

- Language: css
- Description: CSS examples for the dashboard grid and bonus card-flip interaction.

```css
/* Layout */
.app {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
}

/* Card Flip */
.card {
  perspective: 1000px;
}

.card-inner {
  display: grid;
  transform-style: preserve-3d;
  transition: transform 0.6s;
}

.card-front,
.card-back {
  grid-area: 1 / 1;
  backface-visibility: hidden;
}

.card-back {
  transform: rotateY(180deg);
}

.card:hover .card-inner,
.card:focus-within .card-inner {
  transform: rotateY(180deg);
}
```

## Resources

- Kind: reference
  - Name: Design
  - URL: https://mudabbir.vercel.app/
- Kind: reference
  - Name: Images
  - URL: https://tinyurl.com/task5-images
