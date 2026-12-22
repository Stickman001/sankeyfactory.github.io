import { AppData } from "./DataSaves/AppData";
import { HtmlUtils } from "./DomUtils/HtmlUtils";
import { GameSettings } from "./GameData/GameSettings";

/** Lets the user pick the game's recipe cost and power consumption multipliers for the plan. */
export class GameSettingsModal
{
    constructor()
    {
        this.createOptions(
            GameSettingsModal._partsCostOptions,
            GameSettings.recipePartsCostMultipliers,
            value => ({ ...GameSettings.instance.values, recipePartsCostMultiplier: value })
        );

        this.createOptions(
            GameSettingsModal._powerOptions,
            GameSettings.powerConsumptionMultipliers,
            value => ({ ...GameSettings.instance.values, powerConsumptionMultiplier: value })
        );

        GameSettingsModal._openModalButton.addEventListener("click", (event) =>
        {
            event.stopPropagation();
            this.openModal();
        });

        GameSettingsModal._closeButton.addEventListener("click", (event) =>
        {
            event.stopPropagation();
            this.closeModal();
        });

        GameSettingsModal._resetButton.addEventListener("click", () =>
        {
            AppData.instance.changeGameSettings({ recipePartsCostMultiplier: 1, powerConsumptionMultiplier: 1 });
        });

        window.addEventListener("keydown", (event) =>
        {
            if (event.code === "Escape" && this._isOpened)
            {
                event.stopPropagation();
                event.preventDefault();
                this.closeModal();
            }
        });

        GameSettingsModal._modalContainer.querySelector(".modal-window")!.addEventListener("click", (event) =>
        {
            event.stopPropagation();
        });

        GameSettingsModal._modalContainer.addEventListener("click", (event) =>
        {
            event.stopPropagation();
            this.closeModal();
        });

        GameSettings.instance.addEventListener(GameSettings.changedEvent, () => this.updateDisplay());

        this.updateDisplay();
    }

    public openModal(): void
    {
        GameSettingsModal._modalContainer.classList.remove("hidden");
        this._isOpened = true;
    }

    private closeModal(): void
    {
        GameSettingsModal._modalContainer.classList.add("hidden");
        this._isOpened = false;
    }

    private createOptions(
        container: HTMLDivElement,
        values: readonly number[],
        settingsFor: (value: number) => GameSettings.Values): void
    {
        for (const value of values)
        {
            let option = HtmlUtils.createHtmlElement("div", "option");

            option.innerText = value === 1 ? "x1 (default)" : `x${value}`;
            option.dataset.value = `${value}`;

            option.addEventListener("click", () =>
            {
                AppData.instance.changeGameSettings(settingsFor(value));
            });

            container.appendChild(option);
        }
    }

    private updateDisplay(): void
    {
        let settings = GameSettings.instance;

        GameSettingsModal.markSelected(GameSettingsModal._partsCostOptions, settings.recipePartsCostMultiplier);
        GameSettingsModal.markSelected(GameSettingsModal._powerOptions, settings.powerConsumptionMultiplier);

        HtmlUtils.toggleClass(GameSettingsModal._resetButton, "disabled", settings.isDefault);

        // Marks the button while the plan uses non-default settings.
        HtmlUtils.toggleClass(GameSettingsModal._openModalButton, "modified", !settings.isDefault);

        GameSettingsModal._openModalButton.title = settings.isDefault
            ? "Game settings"
            : `Game settings (parts cost x${settings.recipePartsCostMultiplier}, `
            + `power consumption x${settings.powerConsumptionMultiplier})`;
    }

    private static markSelected(container: HTMLDivElement, selectedValue: number): void
    {
        for (const option of container.querySelectorAll<HTMLDivElement>("div.option"))
        {
            HtmlUtils.toggleClass(option, "selected", +option.dataset.value! === selectedValue);
        }
    }

    private _isOpened = false;

    private static _modalContainer = document.querySelector("#game-settings-container") as HTMLDivElement;

    private static _closeButton = this._modalContainer.querySelector(".title-row .close") as HTMLDivElement;
    private static _resetButton = this._modalContainer.querySelector(".reset-button") as HTMLDivElement;

    private static _partsCostOptions =
        this._modalContainer.querySelector("#recipe-parts-cost-setting .options") as HTMLDivElement;
    private static _powerOptions =
        this._modalContainer.querySelector("#power-consumption-setting .options") as HTMLDivElement;

    private static _openModalButton = document.querySelector("#open-game-settings") as HTMLDivElement;
}
