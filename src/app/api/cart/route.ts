import { NextResponse } from "next/server";
import { getCartController } from "@/container/cart";

export async function GET() {
  try {
    const cart = await getCartController().fetchCurrent();
    return NextResponse.json({ cart });
  } catch (error) {
    console.error("Failed to load cart", error);
    return NextResponse.json(
      { cart: null, error: "Unable to load cart" },
      { status: 500 }
    );
  }
}

export async function POST() {
  try {
    const cart = await getCartController().fetchCurrent();
    return NextResponse.json({ cart });
  } catch (error) {
    console.error("Failed to initialize cart", error);
    return NextResponse.json(
      { cart: null, error: "Unable to initialize cart" },
      { status: 500 }
    );
  }
}



