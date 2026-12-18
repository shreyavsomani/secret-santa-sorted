
import {
  CreateTableCommand,
  DescribeTableCommand,
} from "@aws-sdk/client-dynamodb";

import { client } from "./src/aws/dynamodb.js";

async function createTable() {
  try {
    // Check whether the table already exists
    try {
      await client.send(
        new DescribeTableCommand({
          TableName: "SecretSantaExchanges",
        })
      );

      console.log("SecretSantaExchanges table already exists!");
      return;
    } catch (error) {
      if (error.name !== "ResourceNotFoundException") {
        throw error;
      }
    }

    // Create the table
    await client.send(
      new CreateTableCommand({
        TableName: "SecretSantaExchanges",
        AttributeDefinitions: [
          { AttributeName: "exchangeCode", AttributeType: "S" },
        ],
        KeySchema: [
          { AttributeName: "exchangeCode", KeyType: "HASH" },
        ],
        BillingMode: "PAY_PER_REQUEST",
      })
    );

    console.log("SecretSantaExchanges table created successfully!");
  } catch (error) {
    console.error("Error:", error);
  }
}

createTable();

