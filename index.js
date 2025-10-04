const readline = require("readline");
const fs = require("fs");

function parseMarkdownQuestions(markdown) {
  const questionRegex =
    /\?\[([^\]]+)\](\{[\s\S]*?\})?\[([^\]]+)\]=([_\(\)\[\]|]+)(?:\s*\{([^}]*)\})?\s*((?:(?:\(\)|\[\]|_|\|\|)\s*[^\n]+\n?)*)?/g;

  const questions = [];
  let match;

  while ((match = questionRegex.exec(markdown)) !== null) {
    const [
      fullMatch,
      questionId,
      categoryJson,
      questionText,
      typeIndicator,
      answerBlock,
      optionsBlock,
    ] = match;

    let category = [];
    let metadata = {};

    if (categoryJson) {
      const parsed = JSON.parse(categoryJson);
      category = parsed.category || [];
      metadata = parsed.metadata || {};
    }

    let type = "text";

    switch (true) {
      case typeIndicator.includes("()"):
        type = "radio";
        break;
      case typeIndicator.includes("[]"):
        type = "checkbox";
        break;
      case typeIndicator.includes("||"):
        type = "graph";
        break;
      case typeIndicator.includes("_"):
        type = "text";
        break;
    }

    const question = {
      type,
      points: 1,
      category,
      question: questionText,
      solution: "",
      questionId,
    };

    if (Object.keys(metadata).length > 0) {
      question.metadata = metadata;
    }

    if (type === "radio" || type === "checkbox") {
      const options = [];

      if (optionsBlock && optionsBlock.trim()) {
        const optionPattern =
          type === "radio" ? /^\(\)\s*(.+)$/gm : /^\[\]\s*(.+)$/gm;

        let optionMatch;
        while ((optionMatch = optionPattern.exec(optionsBlock)) !== null) {
          options.push(optionMatch[1].trim());
        }
      }

      if (options.length > 0) {
        question.options = options;
      }

      if (answerBlock && answerBlock.trim()) {
        const answerStr = answerBlock.trim(); // already contains "1" or "1,2"

        if (type === "radio") {
          question.answer = parseInt(answerStr, 10);
        } else if (type === "checkbox") {
          question.answer = answerStr
            .split(",")
            .map((a) => parseInt(a.trim(), 10));
        }
      }
    }

    questions.push(question);
  }

  return questions;
}

const sampleInput = `Let's begin by getting to know our data. 

* Click :ti[ti-about-dataset] in the bottom left corner of your screen.  

# test header

?[question_1]{"category":["data"]}[How was this data collected?]=_

?[question_2]{"category":["data2"]}[What type of attributes have been collected about each student in the sample?]=() {3}
() Numerical only
() Categorical only
() Both numerical and categorical

?[question_3]{"category":["KSA 2"],"metadata":{"Crosscutting Concept(s)":["Patterns"],"NGSS DCI":["ESS1.B"],"Science & Engineering Practice(s)":["Analyzing and Interpreting Data"]}}[Where do shadows form?]=[] {2,4}
[] Behind the person or object
[] In front of the person or object
[] It depends on where the sun is
[] It depends on where the moon is

?[question_4]{"category":[]}[Capture the final outcome of the plot.]=|| {}`;

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

rl.question("Do you want to use the sample string? (y/n): ", (answer) => {
  if (answer.toLowerCase() === "y") {
    const result = parseMarkdownQuestions(sampleInput);
    fs.writeFile("output.json", JSON.stringify(result, null, 2), (err) => {
      if (err) {
        console.error("Error writing output.json:", err);
      } else {
        console.log("\nOutput saved to output.json");
      }
      rl.close();
    });
  } else {
    rl.question("Please enter your markdown file path: ", (filePath) => {
      fs.readFile(filePath, "utf8", (err, data) => {
        if (err) {
          console.error("Error reading file:", err);
          rl.close();
          return;
        }
        const result = parseMarkdownQuestions(data);
        fs.writeFile("output.json", JSON.stringify(result, null, 2), (err) => {
          if (err) {
            console.error("Error writing output.json:", err);
          } else {
            console.log("\nOutput saved to output.json");
          }
          rl.close();
        });
      });
    });
  }
});
