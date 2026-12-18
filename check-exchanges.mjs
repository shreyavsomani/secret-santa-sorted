import { ScanCommand } from "@aws-sdk/lib-dynamodb";
import { dynamodb } from "./src/aws/dynamodb.js";

async function checkExchanges() {
  try {
    const result = await dynamodb.send(
      new ScanCommand({
        TableName: "SecretSantaExchanges",
      })
    );

    console.log("Saved exchanges:");
    console.log(JSON.stringify(result.Items, null, 2));
  } catch (error) {
    console.error("Error:", error);
  }
}

checkExchanges();