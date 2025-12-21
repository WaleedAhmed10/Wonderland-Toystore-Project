class Toy {
    constructor(name, price, quantity, category, attributes, image_url) {
        this.name = name;
        this.price = price;
        this.quantity = quantity;
        this.category = category;
        this.attributes = attributes; // e.g., "Battery: AA"
        this.image_url = image_url;
    }
}

module.exports = Toy;
