import { ListTablesCommand } from "@aws-sdk/client-dynamodb";
import { client } from "./src/aws/dynamodb.js";

async function testConnection() {
  try {
    const result = await client.send(new ListTablesCommand({}));

    console.log("Connected to DynamoDB Local!");
    console.log("Tables:", result.TableNames);
  } catch (error) {
    console.error("Connection failed:", error);
  }
}

testConnection();