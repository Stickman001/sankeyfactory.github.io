// Ignore import error as the file only appears on launch of the exporting tool.
// @ts-ignore
import satisfactoryData from '../../dist/GameData/Satisfactory.json';

import { GameMachine } from './GameMachine';
import { GameRecipe } from './GameRecipe';
import { GameSettings } from './GameSettings';

export function satisfactoryIconPath(path: string): string
{
    return `GameData/SatisfactoryIcons/${path}`;
}

export function toItemsInMinute(amount: number, consumingTime: number): number
{
    return (60 / consumingTime) * amount;
}

export function overclockPower(power: number, overclockRatio: number, powerExponent: number): number
{
    return power * Math.pow(overclockRatio, powerExponent);
}

export function overclockToShards(overclockRatio: number): number
{
    if (overclockRatio <= 1)
    {
        return 0;
    }

    return Math.ceil((overclockRatio - 1) / 0.5);
}

/**
 * Returns a copy of the recipe with ingredient amounts scaled by the "Recipe Parts Cost Multiplier"
 * game setting. Products and crafting time are unaffected. Power generator fuel isn't a crafting
 * recipe in the game, so those recipes are returned unchanged.
 */
export function applyRecipePartsCost<T extends GameRecipe>(recipe: T): T
{
    let multiplier = GameSettings.instance.recipePartsCostMultiplier;

    if (multiplier === 1 || recipe.producedPower != undefined)
    {
        return recipe;
    }

    return {
        ...recipe,
        ingredients: recipe.ingredients.map(ingredient => ({
            id: ingredient.id,
            amount: scaleRecipePartCost(ingredient, multiplier),
        })),
    };
}

/** Returns a copy of the machine with power usage scaled by the "Power Consumption Multiplier" game setting. */
export function applyPowerConsumption<T extends GameMachine>(machine: T): T
{
    let multiplier = GameSettings.instance.powerConsumptionMultiplier;

    if (multiplier === 1)
    {
        return machine;
    }

    return { ...machine, powerConsumption: machine.powerConsumption * multiplier };
}

/**
 * The game rounds scaled costs to whole units (half rounds up) and never goes below one unit.
 * Items are counted whole, while fluids and gases are counted in thousandths of a cubic meter.
 * For example, 3 Iron Ingots at x0.5 cost 2 (1.5 rounded up).
 */
function scaleRecipePartCost(resource: RecipeResource, multiplier: number): number
{
    let form = loadSatisfactoryResource(resource.id).form;
    let unitsPerAmount = (form === "LIQUID" || form === "GAS") ? 1000 : 1;

    // toFixed removes floating point noise so exact halves round the way the game does.
    let scaledUnits = +(resource.amount * unitsPerAmount * multiplier).toFixed(6);

    return Math.max(1, Math.round(scaledUnits)) / unitsPerAmount;
}

export function loadSatisfactoryResource(resourceId: string): Resource
{
    let resource = satisfactoryData.resources.find(
        (resourceData: typeof satisfactoryData.resources[0]) =>
        {
            return resourceData.id === resourceId;
        }
    );

    if (resource == undefined)
    {
        throw Error(`Couldn't find resource "${resourceId}"`);
    }

    // JSON imports type `form` as a plain string.
    return resource as Resource;
}

export function loadSatisfactoryRecipe(recipeId: string): { recipe: GameRecipe, machine: GameMachine; }
{
    for (const machine of satisfactoryData.machines)
    {
        let result = machine.recipes.find((recipe: GameRecipe) => recipe.id === recipeId);

        if (result != undefined)
        {
            return { recipe: applyRecipePartsCost(result), machine: applyPowerConsumption(machine) };
        }

        let alternate = machine.alternateRecipes.find((recipe: GameRecipe) => recipe.id === recipeId);

        if (alternate != undefined)
        {
            return { recipe: applyRecipePartsCost(alternate), machine: applyPowerConsumption(machine) };
        }
    }

    throw Error(`Couldn't find recipe "${recipeId}"`);
}

/** If there are multiple suitable recipes or none, returns `undefined` */
export function loadSingleSatisfactoryRecipe(requiredItem: { id: string; type: "input" | "output"; }):
    { recipe: GameRecipe; machine: GameMachine; resourceAmount: number; } | undefined
{
    let suitableRecipe: GameRecipe | undefined = undefined;
    let suitableMachine: GameMachine | undefined = undefined;
    let resourceAmount = 0;

    for (const machine of satisfactoryData.machines)
    {
        const findSingle = (recipe: typeof machine.recipes[0], resources: RecipeResource[]) =>
        {
            let foundResource = resources.find(
                resource => resource.id === requiredItem.id
            );

            if (foundResource != undefined)
            {
                if (suitableRecipe != undefined || suitableMachine != undefined)
                {
                    return false;
                }

                suitableRecipe = recipe;
                suitableMachine = machine;
                resourceAmount = foundResource.amount;
            }

            return true;
        };

        for (const recipe of machine.recipes)
        {
            if ((requiredItem.type === "input" && !findSingle(recipe, recipe.ingredients))
                || (requiredItem.type === "output" && !findSingle(recipe, recipe.products)))
            {
                return undefined;
            }
        }

        for (const recipe of machine.alternateRecipes)
        {
            if ((requiredItem.type === "input" && !findSingle(recipe, recipe.ingredients))
                || (requiredItem.type === "output" && !findSingle(recipe, recipe.products)))
            {
                return undefined;
            }
        }
    }

    if (suitableRecipe == undefined || suitableMachine == undefined)
    {
        return undefined;
    }
    else
    {
        let recipe: GameRecipe = applyRecipePartsCost(suitableRecipe);
        let resources = requiredItem.type === "input" ? recipe.ingredients : recipe.products;

        return {
            recipe: recipe,
            machine: applyPowerConsumption(suitableMachine),
            resourceAmount: resources.find(resource => resource.id === requiredItem.id)?.amount ?? resourceAmount,
        };
    }
}
