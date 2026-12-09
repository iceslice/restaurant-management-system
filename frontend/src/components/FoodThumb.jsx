export default function FoodThumb({ food, large = false }) {
  return (
    <div className={`thumb ${large ? "thumb-lg" : ""}`}>
      {food.image ? <img src={food.image} alt={food.name} /> : <span aria-hidden="true">{food.name[0]}</span>}
    </div>
  );
}
