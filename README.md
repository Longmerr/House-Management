# Household Expense Manager

A local website make for (Maybe i deploy this later IDK), anyway this website help the user manager different house, each house has it own resident/rent, the report use the time on your computer to determine the month report feel free to leave comment on what i did wrong or what horrendous thing i did.

P/s: this was make with the help of co-pilot 

P/s p/s: the button to change the theme between dark and light give the user a flash i change it later maybe...

*TODO
+ add actual rotatable 3d model for the house 
+ add way for user to change avatar and profile name
+ add a way for user to choose which month report they want to see + which month to create a bill for 


## Run locally

Requirements: Node.js 20.19+, JDK 17+, and Maven. Run the commands from the downloaded repository folder. Install the website dependencies once:

```powershell
npm ci
```

Start the API in one terminal:

```powershell
cd backend
mvn spring-boot:run
```

In a second terminal opened at the repository folder, start the website:

```powershell
npm run dev
```

Open `http://127.0.0.1:5173/`. Keep both terminals running while using the app; press **Ctrl+C** in each to stop the services. If you only want to view the website without the API, run `npm run dev` by itself.

### Where your data is stored

When the API is running, household data is saved on your computer, outside the downloaded repository, in your operating-system user's home folder:

- Windows: `%USERPROFILE%\.household-manager\household-data.json` (for example, `C:\Users\YourName\.household-manager\household-data.json`)
- macOS/Linux: `~/.household-manager/household-data.json`

The folder and file are created automatically when the app first saves data. The file stays on that computer To choose another location, set the `HOUSEHOLD_DATA_FILE` environment variable before starting the API. If the API is not running, the website instead saves data in that browser.

The API listens on `127.0.0.1:8080`

If the API is unavailable, the UI saves data in this browser and displays a connection warning. The old `/legacy.html` path redirects to the current app.

## Use the app

1. Select **Add a home** to create your first house. Enter a name and optional address.
2. Use the left and right arrows to switch houses, then select a house to open its dashboard. Refreshing while in a house reopens the current workspace tab.
3. Open **Settings** to set the house's monthly rent, choose an even or custom rent split, and manage residents. Configured rent is included automatically; do not add it as a bill.
4. On the dashboard, choose **Add bill** to enter a bill name, amount, category, and split method. Selecting a category suggests a matching expense name that you can edit. For a custom split, the bill amount is calculated from the resident amounts as you type. Bills are assigned to the current month according to your computer's local date; each bill stores its month as `YYYY-MM`. Amount fields add thousands separators as you type.
5. Open **Report** to see each resident's monthly share, including their rent portion and share of every bill. Choose **Copy report** to copy the breakdown in English and Vietnamese. Standard bill labels are translated; custom expense names are kept as entered with their category translated. Equal, weighted, and custom bill splits are calculated automatically, with rounding handled so shares add up to each amount.
6. Open **Monthly Bills** to review, remove, or mark bills paid or unpaid. Choose USD or VND in **Settings**, and use the sun/moon button in the header to switch themes.
