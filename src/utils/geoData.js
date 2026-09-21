import { Country, City } from 'country-state-city';

/**
 * Get all countries formatted for dropdowns or selection
 * @returns {Array<{ value: string, label: string, name: string, code: string, flag: string }>}
 */
export const getCountryOptions = () => {
    try {
        const countries = Country.getAllCountries();
        return countries
            .map((c) => ({
                value: c.isoCode,
                label: c.name,
                name: c.name,
                code: c.isoCode,
                flag: c.flag || '',
            }))
            .sort((a, b) => a.label.localeCompare(b.label));
    } catch {
        return [];
    }
};

/**
 * Get full country name by ISO-2 code
 * @param {string} countryCode - ISO-2 country code (e.g., 'BD', 'US')
 * @returns {string} Country name or fallback code
 */
export const getCountryName = (countryCode) => {
    if (!countryCode) return '';
    try {
        const country = Country.getCountryByCode(countryCode.toUpperCase());
        return country?.name || countryCode;
    } catch {
        return countryCode;
    }
};

/**
 * Get country flag emoji by ISO-2 code
 * @param {string} countryCode
 * @returns {string}
 */
export const getCountryFlag = (countryCode) => {
    if (!countryCode) return '';
    try {
        const country = Country.getCountryByCode(countryCode.toUpperCase());
        return country?.flag || '';
    } catch {
        return '';
    }
};

/**
 * Get deduplicated and sorted city options for a given country ISO-2 code
 * @param {string} countryCode - ISO-2 country code
 * @returns {Array<{ value: string, label: string }>}
 */
export const getCityOptions = (countryCode) => {
    if (!countryCode) return [];
    try {
        const rawCities = City.getCitiesOfCountry(countryCode.toUpperCase()) || [];
        const uniqueNames = Array.from(
            new Set(rawCities.map((c) => c.name?.trim()).filter(Boolean))
        ).sort((a, b) => a.localeCompare(b));

        return uniqueNames.map((cityName) => ({
            value: cityName,
            label: cityName,
        }));
    } catch {
        return [];
    }
};

export default {
    getCountryOptions,
    getCountryName,
    getCountryFlag,
    getCityOptions,
};
