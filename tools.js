export async function getCurrentWeather() {
  const weather = {
    temperatur: "20",
    Unit: "C",
    condition: "cloudy",
  };
  return JSON.stringify(weather);
}

export async function getLocation() {
  return "Bengaluru";
}
