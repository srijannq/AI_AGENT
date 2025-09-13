import dotenv from "dotenv";
dotenv.config({ path: "secret.env" });
export async function getCurrentWeather(cityName, countryName) {
  try {
    const response = await fetch(
      `http://api.openweathermap.org/data/2.5/weather?q=${cityName},${countryName}&appid=${process.env.WEATHER_API}`
    );
    return await response.json();
  } catch (error) {
    console.log(error);
  }
}

export async function getLocation() {
  try {
    const response = await fetch("https://ipapi.co/json/");
    const text = await response.json();
    return JSON.stringify(text);
  } catch (err) {
    console.log(err);
  }
}
