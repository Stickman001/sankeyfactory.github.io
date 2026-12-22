/**
 * Mirrors the game's world settings that change recipe costs and machine power.
 * Values are stored with each plan, see `AppData.SerializableData`.
 */
export class GameSettings extends EventTarget
{
    public static readonly changedEvent = "game-settings-changed";

    public static readonly recipePartsCostMultipliers = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] as const;
    public static readonly powerConsumptionMultipliers = [0.25, 0.5, 0.75, 1, 2, 5] as const;

    public static get instance(): GameSettings
    {
        return GameSettings._instance;
    }

    public get recipePartsCostMultiplier(): number
    {
        return this._recipePartsCostMultiplier;
    }

    public get powerConsumptionMultiplier(): number
    {
        return this._powerConsumptionMultiplier;
    }

    public get isDefault(): boolean
    {
        return this._recipePartsCostMultiplier === 1 && this._powerConsumptionMultiplier === 1;
    }

    /**
     * Values that aren't one of the game's options are replaced with the default (1).
     * @returns Whether any value changed.
     */
    public set(values: GameSettings.Values): boolean
    {
        let partsCost = GameSettings.validOrDefault(
            values.recipePartsCostMultiplier,
            GameSettings.recipePartsCostMultipliers
        );

        let power = GameSettings.validOrDefault(
            values.powerConsumptionMultiplier,
            GameSettings.powerConsumptionMultipliers
        );

        if (partsCost === this._recipePartsCostMultiplier && power === this._powerConsumptionMultiplier)
        {
            return false;
        }

        this._recipePartsCostMultiplier = partsCost;
        this._powerConsumptionMultiplier = power;

        this.dispatchEvent(new Event(GameSettings.changedEvent));

        return true;
    }

    public get values(): GameSettings.Values
    {
        return {
            recipePartsCostMultiplier: this._recipePartsCostMultiplier,
            powerConsumptionMultiplier: this._powerConsumptionMultiplier,
        };
    }

    private static validOrDefault(value: number, options: readonly number[]): number
    {
        return options.includes(value) ? value : 1;
    }

    private constructor()
    {
        super();
    }

    private static readonly _instance = new GameSettings();

    private _recipePartsCostMultiplier = 1;
    private _powerConsumptionMultiplier = 1;
}

export namespace GameSettings
{
    export type Values = { recipePartsCostMultiplier: number, powerConsumptionMultiplier: number; };
}
