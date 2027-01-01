import { useEffect, useRef, useState } from 'react'
import './App.css'

const technologies = [
  { name: 'HTML', icon: '🌐', color: 'orange' },
  { name: 'CSS', icon: '🎨', color: 'blue' },
  { name: 'JavaScript', icon: '〈〉', color: 'yellow' },
  { name: 'React', icon: '⚛', color: 'cyan' },
  { name: 'Node.js', icon: '‹ ›', color: 'green' },
  { name: 'MongoDB', icon: '▤', color: 'mint' },
  { name: 'Java', icon: '☕', color: 'red' },
  { name: 'Python', icon: '›_', color: 'purple' },
  { name: 'C++', icon: '‹ ›', color: 'pink' },
  { name: 'Bootstrap', icon: '▣', color: 'violet' },
]

const difficulties = [
  { name: 'Basic', icon: '🌱', description: 'Start with fundamental concepts', color: 'green' },
  { name: 'Intermediate', icon: '🚀', description: 'Test your developing skills', color: 'blue' },
  { name: 'Advanced', icon: '🏆', description: 'Challenge your expertise', color: 'purple' },
]

const questionBank = {
  HTML: {
    Basic: [
      { question: 'What does HTML stand for?', options: ['Hyper Text Markup Language', 'High Text Machine Language', 'Hyper Transfer Markup Language', 'Home Tool Markup Language'], answer: 0 },
      { question: 'Which tag is used for the largest heading?', options: ['<head>', '<h6>', '<h1>', '<heading>'], answer: 2 },
      { question: 'Which tag creates a hyperlink?', options: ['<link>', '<a>', '<href>', '<url>'], answer: 1 },
      { question: 'Which tag inserts an image?', options: ['<picture>', '<src>', '<image>', '<img>'], answer: 3 },
      { question: 'Which element creates a paragraph?', options: ['<p>', '<para>', '<text>', '<pg>'], answer: 0 },
    ],
    Intermediate: [
      { question: 'Which attribute provides alternative text for an image?', options: ['title', 'alt', 'src', 'name'], answer: 1 },
      { question: 'Which element is used for a table row?', options: ['<td>', '<th>', '<tr>', '<table-row>'], answer: 2 },
      { question: 'Which input type hides entered characters?', options: ['text', 'hidden', 'secure', 'password'], answer: 3 },
      { question: 'Which element represents navigation links?', options: ['<nav>', '<navigate>', '<links>', '<menuitem>'], answer: 0 },
      { question: 'Which attribute makes a form field mandatory?', options: ['validate', 'required', 'must', 'mandatory'], answer: 1 },
    ],
    Advanced: [
      { question: 'Which attribute associates a label with a form control?', options: ['name', 'target', 'for', 'control'], answer: 2 },
      { question: 'Which element is used to embed another webpage?', options: ['<frame>', '<embed-page>', '<window>', '<iframe>'], answer: 3 },
      { question: 'Which attribute helps defer script execution until HTML parsing is complete?', options: ['defer', 'async-only', 'delay', 'wait'], answer: 0 },
      { question: 'Which element provides a caption for a figure?', options: ['<caption>', '<figcaption>', '<summary>', '<legend>'], answer: 1 },
      { question: 'Which attribute specifies that an input must match a pattern?', options: ['match', 'validate', 'pattern', 'regex'], answer: 2 },
    ],
  },

  CSS: {
    Basic: [
      { question: 'What does CSS stand for?', options: ['Creative Style Sheets', 'Cascading Style Sheets', 'Computer Style Syntax', 'Colorful Style Sheets'], answer: 1 },
      { question: 'Which property changes text color?', options: ['font-color', 'text-color', 'color', 'foreground'], answer: 2 },
      { question: 'Which symbol selects a class?', options: ['.', '#', '*', '&'], answer: 0 },
      { question: 'Which property changes background color?', options: ['background-color', 'color-fill', 'bgcolor', 'background-style'], answer: 0 },
      { question: 'Which property controls text size?', options: ['text-size', 'font-size', 'font-style', 'size'], answer: 1 },
    ],
    Intermediate: [
      { question: 'Which layout system is one-dimensional?', options: ['Grid', 'Table', 'Flexbox', 'Float'], answer: 2 },
      { question: 'What does z-index control?', options: ['Text size', 'Stacking order', 'Transparency', 'Spacing'], answer: 1 },
      { question: 'Which unit is relative to the root font size?', options: ['em', 'px', 'rem', 'vh'], answer: 2 },
      { question: 'Which property adds space inside an element border?', options: ['margin', 'padding', 'gap', 'outline'], answer: 1 },
      { question: 'Which pseudo-class applies when a pointer is over an element?', options: [':focus', ':active', ':hover', ':visited'], answer: 2 },
    ],
    Advanced: [
      { question: 'Which CSS feature defines reusable custom properties?', options: ['CSS variables', 'Mixins', 'Imports', 'Selectors'], answer: 0 },
      { question: 'What does minmax() commonly do in CSS Grid?', options: ['Sets two colors', 'Defines a size range', 'Creates animation', 'Sets margins'], answer: 1 },
      { question: 'Which rule defines keyframes for animation?', options: ['@media', '@import', '@keyframes', '@supports'], answer: 2 },
      { question: 'Which selector has the highest specificity?', options: ['Element selector', 'Class selector', 'ID selector', 'Universal selector'], answer: 2 },
      { question: 'What does the contain property help with?', options: ['Layout and rendering isolation', 'Font loading', 'Text wrapping', 'Color inheritance'], answer: 0 },
    ],
  },

  JavaScript: {
    Basic: [
      { question: 'Which keyword declares a variable that can be reassigned?', options: ['const', 'let', 'fixed', 'static'], answer: 1 },
      { question: 'What is the type of "Hello"?', options: ['Number', 'Boolean', 'String', 'Object'], answer: 2 },
      { question: 'Which operator checks strict equality?', options: ['=', '==', '===', '!='], answer: 2 },
      { question: 'Which method displays a message in the console?', options: ['console.log()', 'print()', 'echo()', 'display()'], answer: 0 },
      { question: 'Which value represents an intentional absence of value?', options: ['0', 'null', '" "', 'true'], answer: 1 },
    ],
    Intermediate: [
      { question: 'Which array method creates a new array by transforming elements?', options: ['forEach()', 'map()', 'push()', 'pop()'], answer: 1 },
      { question: 'What does JSON.parse() do?', options: ['Converts an object to JSON', 'Parses JSON text into a value', 'Deletes JSON', 'Validates HTML'], answer: 1 },
      { question: 'Which keyword handles errors in a try block?', options: ['catch', 'error', 'throw', 'finally'], answer: 0 },
      { question: 'What does === compare?', options: ['Only values', 'Only types', 'Value and type', 'Object size'], answer: 2 },
      { question: 'Which method adds an item to the end of an array?', options: ['shift()', 'push()', 'unshift()', 'slice()'], answer: 1 },
    ],
    Advanced: [
      { question: 'What is a closure?', options: ['A loop', 'A function retaining access to its lexical scope', 'A class constructor', 'A browser event'], answer: 1 },
      { question: 'Which method waits for all promises to fulfill, or rejects if one rejects?', options: ['Promise.all()', 'Promise.race()', 'Promise.resolve()', 'Promise.any()'], answer: 0 },
      { question: 'What does the event loop coordinate?', options: ['CSS rendering only', 'Synchronous code and queued asynchronous callbacks', 'Database tables', 'HTML tags'], answer: 1 },
      { question: 'What does Object.freeze() do?', options: ['Deletes an object', 'Prevents changes to an object itself', 'Copies an object deeply', 'Converts it to JSON'], answer: 1 },
      { question: 'What is the result of typeof null?', options: ['null', 'undefined', 'object', 'boolean'], answer: 2 },
    ],
  },

  React: {
    Basic: [
      { question: 'What is React?', options: ['A JavaScript library', 'A database', 'An operating system', 'A programming language'], answer: 0 },
      { question: 'Who developed React?', options: ['Google', 'Facebook (Meta)', 'Microsoft', 'Amazon'], answer: 1 },
      { question: 'What is JSX?', options: ['JavaScript XML', 'Java Syntax Extension', 'JSON XML', 'JavaScript Extra'], answer: 0 },
      { question: 'Which method creates a React root?', options: ['React.start()', 'ReactDOM.createRoot()', 'React.run()', 'React.renderPage()'], answer: 1 },
      { question: 'Which hook manages state in a functional component?', options: ['useEffect', 'useState', 'useRef', 'useMemo'], answer: 1 },
    ],
    Intermediate: [
      { question: 'What are props in React?', options: ['Internal component state', 'Data passed between components', 'CSS properties', 'Database records'], answer: 1 },
      { question: 'What does useEffect handle?', options: ['Side effects in components', 'Only CSS styling', 'Database creation', 'HTML compilation'], answer: 0 },
      { question: 'Why are keys used when rendering lists?', options: ['To style list items', 'To identify elements between renders', 'To create new components', 'To store passwords'], answer: 1 },
      { question: 'What is a controlled component?', options: ['A component controlled by CSS', 'A form element whose value is managed by React state', 'A component without props', 'A component that cannot update'], answer: 1 },
      { question: 'How do you pass a function to a child component?', options: ['Through props', 'Through HTML comments', 'Through CSS', 'Through localStorage only'], answer: 0 },
    ],
    Advanced: [
      { question: 'What is React reconciliation?', options: ['Comparing virtual DOM changes to update the UI', 'Connecting React to a database', 'Compiling CSS files', 'Creating API endpoints'], answer: 0 },
      { question: 'What does useMemo help optimize?', options: ['Component styling', 'Expensive recalculations', 'Network security', 'HTML structure'], answer: 1 },
      { question: 'What is the purpose of React.lazy()?', options: ['Lazy loading components', 'Deleting unused components', 'Managing application state', 'Creating CSS animations'], answer: 0 },
      { question: 'What is the purpose of useCallback?', options: ['Memoizing function references', 'Creating new HTML elements', 'Fetching database records', 'Replacing useState'], answer: 0 },
      { question: 'What is the purpose of Error Boundaries?', options: ['Handling rendering errors in descendant components', 'Validating CSS properties', 'Managing database connections', 'Handling every asynchronous error automatically'], answer: 0 },
    ],
  },

  'Node.js': {
    Basic: [
      { question: 'What is Node.js?', options: ['A JavaScript runtime environment', 'A database', 'A CSS framework', 'An operating system'], answer: 0 },
      { question: 'Who created Node.js?', options: ['Brendan Eich', 'Ryan Dahl', 'James Gosling', 'Mark Zuckerberg'], answer: 1 },
      { question: 'Which JavaScript engine does Node.js use?', options: ['SpiderMonkey', 'JavaScriptCore', 'V8', 'Chakra'], answer: 2 },
      { question: 'Which command checks the installed Node.js version?', options: ['node --version', 'npm --install', 'node --start', 'version node'], answer: 0 },
      { question: 'What is npm primarily used for?', options: ['Editing code', 'Managing packages and dependencies', 'Designing web pages', 'Creating databases'], answer: 1 },
    ],
    Intermediate: [
      { question: 'Which built-in module can create an HTTP server?', options: ['fs', 'http', 'path', 'events'], answer: 1 },
      { question: 'In CommonJS, what does require() do?', options: ['Loads a module', 'Starts a server', 'Deletes a file', 'Creates a database'], answer: 0 },
      { question: 'Which global object provides information about the current Node.js process?', options: ['window', 'document', 'process', 'browser'], answer: 2 },
      { question: 'Which fs method reads a file asynchronously?', options: ['fs.readFile()', 'fs.readFileSync()', 'fs.openSync()', 'fs.closeSync()'], answer: 0 },
      { question: 'What information is commonly stored in package.json?', options: ['Project metadata and dependencies', 'Only image files', 'Operating system settings', 'Browser bookmarks'], answer: 0 },
    ],
    Advanced: [
      { question: 'What is the event loop responsible for in Node.js?', options: ['Managing asynchronous callbacks and tasks', 'Compiling CSS', 'Rendering HTML pages', 'Creating database tables'], answer: 0 },
      { question: 'What does process.nextTick() do?', options: ['Queues a callback to run before the event loop continues', 'Stops the process', 'Creates a worker thread', 'Deletes the current module'], answer: 0 },
      { question: 'What is a stream in Node.js?', options: ['A way to process data incrementally in chunks', 'A database schema', 'A CSS animation', 'A type of variable'], answer: 0 },
      { question: 'Which built-in module provides worker threads?', options: ['worker_threads', 'http', 'path', 'readline'], answer: 0 },
      { question: 'When does Promise.all() fulfill?', options: ['When all input promises fulfill', 'As soon as the first promise fulfills', 'Only when all promises reject', 'After a fixed timeout'], answer: 0 },
    ],
  },

  MongoDB: {
    Basic: [
      { question: 'What type of database is MongoDB?', options: ['Relational database', 'NoSQL document database', 'Graph database only', 'Spreadsheet application'], answer: 1 },
      { question: 'How does MongoDB store records?', options: ['In tables and rows', 'In documents inside collections', 'In HTML pages', 'In text files only'], answer: 1 },
      { question: 'Which format is commonly used to represent MongoDB documents?', options: ['BSON', 'CSV', 'XML only', 'CSS'], answer: 0 },
      { question: 'What is a collection in MongoDB?', options: ['A group of databases', 'A group of documents', 'A single field', 'A database user'], answer: 1 },
      { question: 'Which shell command displays the available databases?', options: ['show databases', 'list tables', 'display collections', 'db.showAll()'], answer: 0 },
    ],
    Intermediate: [
      { question: 'Which method inserts one document into a collection?', options: ['insertOne()', 'addRow()', 'pushDocument()', 'createRecord()'], answer: 0 },
      { question: 'Which method finds documents that match a query?', options: ['find()', 'searchRows()', 'selectAll()', 'matchDocuments()'], answer: 0 },
      { question: 'What does the $set operator do in an update operation?', options: ['Deletes a document', 'Sets the value of a field', 'Sorts a collection', 'Creates an index'], answer: 1 },
      { question: 'Which method updates a single matching document?', options: ['updateOne()', 'replaceAll()', 'modifyCollection()', 'changeOne()'], answer: 0 },
      { question: 'What is the purpose of an index in MongoDB?', options: ['To improve query performance', 'To encrypt every document', 'To increase document size', 'To replace collections'], answer: 0 },
    ],
    Advanced: [
      { question: 'What is the purpose of the aggregation pipeline?', options: ['To process and transform documents through stages', 'To create user passwords', 'To start the MongoDB server', 'To convert collections into HTML'], answer: 0 },
      { question: 'Which stage filters documents in an aggregation pipeline?', options: ['$group', '$match', '$sort', '$project'], answer: 1 },
      { question: 'What does a compound index contain?', options: ['Multiple indexed fields', 'Only one collection', 'A backup of the database', 'Multiple database servers'], answer: 0 },
      { question: 'What is a replica set designed to provide?', options: ['High availability and redundancy', 'CSS styling for documents', 'Automatic schema generation only', 'A replacement for queries'], answer: 0 },
      { question: 'What is a MongoDB transaction used for?', options: ['Executing multiple operations as one atomic unit', 'Compressing image files', 'Creating database users only', 'Sorting fields alphabetically'], answer: 0 },
    ],
  },
  Java: {
    Basic: [
      { question: 'Who developed Java?', options: ['Dennis Ritchie', 'James Gosling', 'Bjarne Stroustrup', 'Guido van Rossum'], answer: 1 },
      { question: 'Which keyword is used to create a class in Java?', options: ['function', 'define', 'class', 'struct'], answer: 2 },
      { question: 'Which method is the entry point of a Java application?', options: ['start()', 'main()', 'run()', 'init()'], answer: 1 },
      { question: 'Which symbol ends most Java statements?', options: ['.', ':', ';', ','], answer: 2 },
      { question: 'Which data type stores true or false values?', options: ['int', 'String', 'boolean', 'char'], answer: 2 },
    ],
    Intermediate: [
      { question: 'Which keyword is used to inherit a class in Java?', options: ['implements', 'extends', 'inherits', 'super'], answer: 1 },
      { question: 'What is method overloading?', options: ['Using multiple methods with the same name but different parameters', 'Replacing a class', 'Deleting methods', 'Calling a method repeatedly'], answer: 0 },
      { question: 'Which collection does not allow duplicate elements?', options: ['ArrayList', 'LinkedList', 'HashSet', 'Vector'], answer: 2 },
      { question: 'Which keyword refers to the current object?', options: ['super', 'this', 'static', 'final'], answer: 1 },
      { question: 'What is the purpose of a constructor?', options: ['Destroy an object', 'Initialize an object', 'Import a package', 'Handle exceptions'], answer: 1 },
    ],
    Advanced: [
      { question: 'What is the main purpose of the Java Virtual Machine (JVM)?', options: ['Compile HTML', 'Execute Java bytecode', 'Manage databases', 'Design user interfaces'], answer: 1 },
      { question: 'Which keyword prevents a method from being overridden?', options: ['static', 'private', 'final', 'abstract'], answer: 2 },
      { question: 'What is the purpose of the synchronized keyword?', options: ['Control concurrent access to shared resources', 'Create a new thread', 'Stop garbage collection', 'Import external libraries'], answer: 0 },
      { question: 'Which interface is commonly used to define a task for a thread?', options: ['Serializable', 'Runnable', 'Comparable', 'Cloneable'], answer: 1 },
      { question: 'What does the volatile keyword help ensure?', options: ['Object immutability', 'Visibility of variable updates across threads', 'Automatic exception handling', 'Method overloading'], answer: 1 },
    ],
  },


  'C++': {
    Basic: [
      { question: 'Who is credited with creating C++?', options: ['James Gosling', 'Bjarne Stroustrup', 'Dennis Ritchie', 'Guido van Rossum'], answer: 1 },
      { question: 'Which header is commonly used for input and output in C++?', options: ['<stdio.h>', '<iostream>', '<string.h>', '<math.h>'], answer: 1 },
      { question: 'Which operator is used with cout to send output?', options: ['>>', '<<', '==', '&&'], answer: 1 },
      { question: 'Which keyword declares an integer variable?', options: ['integer', 'number', 'int', 'real'], answer: 2 },
      { question: 'Which function is the usual entry point of a C++ program?', options: ['start()', 'main()', 'run()', 'begin()'], answer: 1 },
    ],
    Intermediate: [
      { question: 'What is function overloading in C++?', options: ['Defining functions with the same name but different parameter lists', 'Calling a function repeatedly', 'Using a function in another file only', 'Renaming a function at runtime'], answer: 0 },
      { question: 'Which concept allows a derived class to inherit members from a base class?', options: ['Encapsulation', 'Inheritance', 'Compilation', 'Abstraction'], answer: 1 },
      { question: 'What does a constructor do?', options: ['Initializes an object when it is created', 'Deletes an object', 'Prints a class definition', 'Imports a header file'], answer: 0 },
      { question: 'Which STL container stores elements in a dynamic array?', options: ['std::map', 'std::set', 'std::vector', 'std::stack'], answer: 2 },
      { question: 'Which symbol is used to access a member through a pointer to an object?', options: ['.', '->', '::', '&'], answer: 1 },
    ],
    Advanced: [
      { question: 'What is the purpose of a virtual function in C++?', options: ['Enable runtime polymorphism through dynamic dispatch', 'Prevent a class from being created', 'Allocate memory on the stack only', 'Make a function execute at compile time'], answer: 0 },
      { question: 'What is RAII in C++?', options: ['Resource management tied to object lifetime', 'A method for sorting arrays', 'A runtime type of inheritance', 'A special loop construct'], answer: 0 },
      { question: 'What does std::move typically enable?', options: ['A move operation by casting to an rvalue reference', 'A deep copy of every object', 'Automatic garbage collection', 'Thread synchronization'], answer: 0 },
      { question: 'What is the purpose of a pure virtual function?', options: ['To make a class abstract when declared appropriately', 'To make a function private', 'To force inline compilation', 'To allocate an object dynamically'], answer: 0 },
      { question: 'Which smart pointer type expresses exclusive ownership of a dynamically allocated object?', options: ['std::shared_ptr', 'std::weak_ptr', 'std::unique_ptr', 'std::auto_ptr'], answer: 2 },
    ],
  },


  Bootstrap: {
    Basic: [
      { question: 'What is Bootstrap?', options: ['A JavaScript runtime', 'A front-end framework for building responsive websites', 'A database management system', 'A programming language'], answer: 1 },
      { question: 'Which class creates a responsive fixed-width or fluid-width container?', options: ['.container', '.wrapper-fluid-only', '.box', '.section'], answer: 0 },
      { question: 'Which class is commonly used to create a primary button?', options: ['.button-primary', '.btn-primary', '.primary-btn', '.button-blue'], answer: 1 },
      { question: 'Which class starts a Bootstrap grid row?', options: ['.grid-row', '.columns', '.row', '.container-row'], answer: 2 },
      { question: 'Which class adds a success-colored background to an element?', options: ['.bg-success', '.background-green', '.success-bg-color', '.color-success'], answer: 0 },
    ],
    Intermediate: [
      { question: 'In Bootstrap 5, which breakpoint prefix targets screens that are at least 768px wide by default?', options: ['sm', 'md', 'lg', 'xl'], answer: 1 },
      { question: 'What is the purpose of the .g-3 class on a Bootstrap row?', options: ['Set the row to three columns', 'Apply a gutter size between columns', 'Make the row three times wider', 'Hide the third column'], answer: 1 },
      { question: 'Which attribute activates a collapsible Bootstrap component in Bootstrap 5?', options: ['data-toggle', 'data-bs-toggle', 'bootstrap-toggle', 'aria-toggle'], answer: 1 },
      { question: 'Which utility class hides an element on all screen sizes?', options: ['.invisible-only', '.d-none', '.hide-all', '.display-zero'], answer: 1 },
      { question: 'Which class makes a navbar expand at the large breakpoint?', options: ['.navbar-expand-lg', '.navbar-large', '.nav-expand-xl', '.navbar-responsive-lg'], answer: 0 },
    ],
    Advanced: [
      { question: 'Which approach is used to customize Bootstrap Sass variables before compiling the framework?', options: ['Override variables before importing Bootstrap Sass', 'Edit the browser cache', 'Add variables after the compiled CSS has loaded', 'Rename the Bootstrap JavaScript file'], answer: 0 },
      { question: 'What does the .visually-hidden class do?', options: ['Removes an element from the accessibility tree', 'Hides content visually while keeping it available to screen readers', 'Makes text transparent but keeps its layout only', 'Disables keyboard focus for the page'], answer: 1 },
      { question: 'Which Bootstrap 5 component is designed to display content in a layer above the page, with a backdrop?', options: ['Breadcrumb', 'Pagination', 'Modal', 'Progress'], answer: 2 },
      { question: 'Which Bootstrap utility applies responsive display behavior at the medium breakpoint and above?', options: ['.d-md-flex', '.display-md-flex-only', '.flex-medium', '.md-display-flex'], answer: 0 },
      { question: 'Which statement about Bootstrap 5 JavaScript plugins is correct?', options: ['They require jQuery in every setup', 'They can be used with data attributes and do not require jQuery', 'They only work when Sass is enabled', 'They replace the browser DOM API'], answer: 1 },
    ],
  },

  Python: {
    Basic: [
      { question: 'Who created the Python programming language?', options: ['James Gosling', 'Guido van Rossum', 'Dennis Ritchie', 'Brendan Eich'], answer: 1 },
      { question: 'Which file extension is commonly used for Python files?', options: ['.java', '.html', '.py', '.css'], answer: 2 },
      { question: 'Which function displays output in Python?', options: ['echo()', 'print()', 'show()', 'writeLine()'], answer: 1 },
      { question: 'Which symbol starts a single-line comment in Python?', options: ['//', '<!--', '#', '/*'], answer: 2 },
      { question: 'Which of these is a valid Python data type?', options: ['int', 'numberOnly', 'characterArray', 'decimalText'], answer: 0 },
    ],
    Intermediate: [
      { question: 'Which keyword is used to define a function in Python?', options: ['func', 'function', 'def', 'define'], answer: 2 },
      { question: 'What does a list comprehension provide?', options: ['A concise way to create lists', 'A way to define classes only', 'A method to install packages', 'A way to stop loops'], answer: 0 },
      { question: 'Which statement is used to handle exceptions?', options: ['try and except', 'if and else', 'for and while', 'def and return'], answer: 0 },
      { question: 'What does the append() method do to a list?', options: ['Removes the first item', 'Adds an item to the end', 'Sorts all items', 'Clears the list'], answer: 1 },
      { question: 'Which built-in function returns the number of items in a collection?', options: ['count()', 'size()', 'length()', 'len()'], answer: 3 },
    ],
    Advanced: [
      { question: 'What is a Python generator primarily used for?', options: ['Producing values lazily on demand', 'Creating database tables', 'Compiling Python to Java', 'Styling terminal output'], answer: 0 },
      { question: 'What does the Global Interpreter Lock (GIL) affect in CPython?', options: ['Access to Python bytecode execution by threads', 'The number of variables in a program', 'The size of Python source files', 'The ability to define classes'], answer: 0 },
      { question: 'What is the purpose of a context manager used with the with statement?', options: ['Managing setup and cleanup of resources', 'Creating a new Python interpreter', 'Converting lists into tuples', 'Declaring global variables'], answer: 0 },
      { question: 'Which special method is called to create and return an iterator from an iterable?', options: ['__next__()', '__iter__()', '__call__()', '__init__()'], answer: 1 },
      { question: 'What does asyncio primarily support?', options: ['Asynchronous programming using an event loop', 'Automatic database normalization', 'Parallel execution of every CPU instruction', 'Static type compilation'], answer: 0 },
    ],
  },

}

const fallbackQuestions = {
  Basic: [
    { question: 'Which of these is a programming language or technology?', options: ['A programming technology', 'A type of monitor', 'A keyboard key', 'A file cabinet'], answer: 0 },
    { question: 'What is the main purpose of learning programming?', options: ['Only browsing websites', 'Giving instructions to computers', 'Charging a battery', 'Printing paper'], answer: 1 },
    { question: 'What does debugging mean?', options: ['Finding and fixing errors', 'Deleting all files', 'Changing a monitor', 'Installing a keyboard'], answer: 0 },
    { question: 'What is a variable commonly used for?', options: ['Storing a value', 'Cooling a computer', 'Displaying a cable', 'Formatting a screen'], answer: 0 },
    { question: 'Which is a good coding practice?', options: ['Use unclear names', 'Never test code', 'Use meaningful names', 'Ignore errors'], answer: 2 },
  ],
  Intermediate: [
    { question: 'Why are functions useful?', options: ['They repeat reusable logic', 'They turn off a computer', 'They replace all data', 'They remove the need to test'], answer: 0 },
    { question: 'What is an array generally used for?', options: ['Storing a collection of values', 'Styling a page', 'Connecting a monitor', 'Compressing a battery'], answer: 0 },
    { question: 'What is an API?', options: ['A way for software systems to communicate', 'A computer screen', 'A programming font', 'A storage cable'], answer: 0 },
    { question: 'What is version control used for?', options: ['Tracking changes in files', 'Increasing screen brightness', 'Cleaning a keyboard', 'Measuring CPU temperature'], answer: 0 },
    { question: 'What is a loop used for?', options: ['Repeating instructions', 'Deleting a program', 'Changing hardware', 'Opening a browser only'], answer: 0 },
  ],
  Advanced: [
    { question: 'What is algorithmic complexity used to describe?', options: ['Resource growth as input size changes', 'The color of code', 'Monitor resolution', 'File naming style'], answer: 0 },
    { question: 'What is recursion?', options: ['A function calling itself', 'A CSS color', 'A database backup', 'A hardware port'], answer: 0 },
    { question: 'What is a race condition?', options: ['A result depending on timing of concurrent operations', 'A syntax color', 'A slow monitor', 'A file extension'], answer: 0 },
    { question: 'What is unit testing?', options: ['Testing individual pieces of software', 'Testing a power supply only', 'Measuring screen size', 'Testing internet speed'], answer: 0 },
    { question: 'What does scalability describe?', options: ['Ability to handle increased workload', 'The font size of code', 'The number of keyboard keys', 'A file format'], answer: 0 },
  ],
}

function loadStorage(key, fallback) {
  try {
    const saved = localStorage.getItem(key)
    return saved ? JSON.parse(saved) : fallback
  } catch {
    return fallback
  }
}

function App() {
  const [page, setPage] = useState('home')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [authMode, setAuthMode] = useState('login')

  const [users, setUsers] = useState(() => loadStorage('cq_users', []))
  const [currentUser, setCurrentUser] = useState(() => loadStorage('cq_currentUser', null))
  const [results, setResults] = useState(() => loadStorage('cq_results', []))

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')

  const [selectedTechnology, setSelectedTechnology] = useState('')
  const [selectedDifficulty, setSelectedDifficulty] = useState('Basic')
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [questionIndex, setQuestionIndex] = useState(0)
  const [timeLeft, setTimeLeft] = useState(120)
  const [lastScore, setLastScore] = useState(null)
  const [quizMessage, setQuizMessage] = useState('')

  const quizSubmitted = useRef(false)

  useEffect(() => {
    localStorage.setItem('cq_users', JSON.stringify(users))
  }, [users])

  useEffect(() => {
    localStorage.setItem('cq_currentUser', JSON.stringify(currentUser))
  }, [currentUser])

  useEffect(() => {
    localStorage.setItem('cq_results', JSON.stringify(results))
  }, [results])

  useEffect(() => {
    if (page !== 'quiz' || timeLeft <= 0) return

    const timer = setInterval(() => {
      setTimeLeft(previous => Math.max(0, previous - 1))
    }, 1000)

    return () => clearInterval(timer)
  }, [page, timeLeft])

  useEffect(() => {
    if (page === 'quiz' && timeLeft === 0) {
      finishQuiz(true)
    }
  }, [page, timeLeft])

  const currentQuestion = questions[questionIndex]

  const userResults = results.filter(
    result => result.email === currentUser?.email
  )

  function openTechnology(technology) {
    setSelectedTechnology(technology)
    setSidebarOpen(false)

    if (currentUser) {
      setPage('difficulty')
    } else {
      setAuthMode('login')
      setPage('auth')
    }
  }

  function handleAuth(event) {
    event.preventDefault()
    setAuthError('')

    const cleanEmail = email.trim().toLowerCase()

    if (!cleanEmail || !password) {
      setAuthError('Please enter your email and password.')
      return
    }

    if (password.length < 6) {
      setAuthError('Password must contain at least 6 characters.')
      return
    }

    if (authMode === 'signup') {
      if (!name.trim()) {
        setAuthError('Please enter your name.')
        return
      }

      if (users.some(user => user.email.toLowerCase() === cleanEmail)) {
        setAuthError('An account with this email already exists.')
        return
      }

      const newUser = {
        name: name.trim(),
        email: cleanEmail,
        password,
      }

      setUsers(previous => [...previous, newUser])
      setCurrentUser({
        name: newUser.name,
        email: newUser.email,
      })

      setPage('dashboard')
      setName('')
      setEmail('')
      setPassword('')
      return
    }

    const existingUser = users.find(
      user =>
        user.email.toLowerCase() === cleanEmail &&
        user.password === password
    )

    if (!existingUser) {
      setAuthError('Invalid email or password. Please register first if you are new.')
      return
    }

    setCurrentUser({
      name: existingUser.name,
      email: existingUser.email,
    })

    setPage('dashboard')
    setPassword('')
  }

  function logout() {
    setCurrentUser(null)
    localStorage.removeItem('cq_currentUser')
    setPage('home')
    setSidebarOpen(false)
    setLastScore(null)
  }

  function beginQuiz(difficulty) {
    const bank = questionBank[selectedTechnology] || fallbackQuestions
    const selectedQuestions = bank[difficulty] || fallbackQuestions[difficulty]

    quizSubmitted.current = false

    setSelectedDifficulty(difficulty)
    setQuestions(selectedQuestions)
    setAnswers({})
    setQuestionIndex(0)
    setTimeLeft(120)
    setLastScore(null)
    setQuizMessage('')
    setPage('quiz')
  }

  function finishQuiz(autoSubmit = false) {
    if (quizSubmitted.current || !questions.length) return

    const unanswered = questions.some(
      (_, index) => answers[index] === undefined
    )

    if (unanswered && !autoSubmit) {
      setQuizMessage('Please answer all questions before submitting.')
      return
    }

    quizSubmitted.current = true

    const correct = questions.reduce(
      (total, question, index) =>
        total + (answers[index] === question.answer ? 1 : 0),
      0
    )

    const result = {
      id: Date.now(),
      name: currentUser?.name || 'Guest',
      email: currentUser?.email || '',
      technology: selectedTechnology,
      difficulty: selectedDifficulty,
      score: correct,
      total: questions.length,
      percentage: Math.round((correct / questions.length) * 100),
      date: new Date().toLocaleString(),
    }

    setLastScore(result)
    setResults(previous => [result, ...previous])
    setQuizMessage('')
    setPage('result')
  }

  function goBack() {
    if (page === 'auth') setPage('home')
    else if (page === 'dashboard') setPage('home')
    else if (page === 'difficulty') setPage('dashboard')
    else if (page === 'quiz') {
      setPage('difficulty')
      setQuizMessage('')
    } else if (page === 'result') setPage('dashboard')
    else if (page === 'results') setPage('dashboard')
  }

  function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60)
    const remaining = seconds % 60

    return `${String(minutes).padStart(2, '0')}:${String(remaining).padStart(2, '0')}`
  }

  return (
    <div className="app-shell">
      <header className="top-navbar">
        <button className="brand" onClick={() => setPage('home')}>
          <span className="brand-logo">⌘</span>
          <span>
            <strong>CodeQuest</strong>
            <small>Learn. Practice. Improve.</small>
          </span>
        </button>

        <nav className="nav-links">
          {currentUser ? (
            <>
              <button onClick={() => setPage('results')}>My Results</button>
              <span className="nav-user">
                Hi, {currentUser.name.split(' ')[0]}
              </span>
              <button className="nav-login" onClick={logout}>Logout</button>
            </>
          ) : (
            <>
              <button onClick={() => setPage('auth')}>My Results</button>
              <button
                className="nav-login"
                onClick={() => {
                  setAuthMode('login')
                  setPage('auth')
                }}
              >
                Login
              </button>
            </>
          )}

          <button
            className="menu-toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle menu"
          >
            {sidebarOpen ? '✕' : '☰'}
          </button>
        </nav>
      </header>

      {sidebarOpen && (
        <>
          <button
            className="menu-overlay"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          />

          <aside className="technology-sidebar">
            <div className="sidebar-heading">
              <div>
                <h2>Explore Technologies</h2>
                <p>Choose a topic to get started</p>
              </div>
              <button
                className="sidebar-close"
                onClick={() => setSidebarOpen(false)}
              >
                ✕
              </button>
            </div>

            <div className="technology-list">
              {technologies.map(technology => (
                <button
                  key={technology.name}
                  className={`technology-item ${
                    selectedTechnology === technology.name ? 'active' : ''
                  }`}
                  onClick={() => openTechnology(technology.name)}
                >
                  <span className={`technology-icon ${technology.color}`}>
                    {technology.icon}
                  </span>
                  <span className="technology-name">{technology.name}</span>
                  <span className="technology-arrow">›</span>
                </button>
              ))}
            </div>

            <div className="sidebar-footer">
              <p>Master your skills one quiz at a time</p>
              <strong>Keep Learning, Keep Growing!</strong>
            </div>
          </aside>
        </>
      )}

      <main className="page-container">
        {page === 'home' && (
          <>
            <section className="welcome-section">
              <div className="welcome-decoration">?</div>

              <div className="welcome-content">
                <span className="welcome-label">WELCOME TO CODEQUEST</span>
                <h1>
                  Test Your Knowledge.
                  <br />
                  Level Up Your Skills.
                </h1>
                <p>
                  Challenge yourself with interactive quizzes across different
                  programming languages and technologies. Learn at your own
                  pace and track your progress.
                </p>
                <button
                  className="primary-button"
                  onClick={() => setSidebarOpen(true)}
                >
                  Explore Quizzes →
                </button>
              </div>
            </section>

            <section className="features-section">
              <h2 className="section-heading-title">
                ✦ Why Choose CodeQuest?
              </h2>

              <div className="feature-grid">
                <article className="feature-card feature-blue">
                  <span className="feature-icon">🏆</span>
                  <h3>Multiple Technologies</h3>
                  <p>
                    Explore quizzes covering HTML, CSS, JavaScript, React,
                    Python and more.
                  </p>
                </article>

                <article className="feature-card feature-purple">
                  <span className="feature-icon">⚡</span>
                  <h3>Three Difficulty Levels</h3>
                  <p>
                    Start with Basic questions and gradually challenge yourself
                    with advanced topics.
                  </p>
                </article>

                <article className="feature-card feature-green">
                  <span className="feature-icon">◎</span>
                  <h3>Instant Feedback</h3>
                  <p>
                    Get detailed results and performance analysis after
                    completing your quizzes.
                  </p>
                </article>
              </div>
            </section>

            <div className="bottom-message">
              ✧ Select any technology to begin your learning adventure!
            </div>
          </>
        )}

        {page === 'auth' && (
          <section className="content-card auth-card">
            <div className="large-icon">✦</div>
            <span className="welcome-label">
              YOUR LEARNING JOURNEY STARTS HERE
            </span>

            <h1>
              {authMode === 'login' ? 'Welcome Back!' : 'Create Your Account'}
            </h1>

            <p>
              {authMode === 'login'
                ? 'Login to continue your learning journey.'
                : 'Register to start practising and tracking your progress.'}
            </p>

            <form className="auth-form" onSubmit={handleAuth}>
              {authMode === 'signup' && (
                <label>
                  Full name
                  <input
                    value={name}
                    onChange={event => setName(event.target.value)}
                    placeholder="Enter your name"
                    required
                  />
                </label>
              )}

              <label>
                Email address
                <input
                  type="email"
                  value={email}
                  onChange={event => setEmail(event.target.value)}
                  placeholder="Enter your email"
                  required
                />
              </label>

              <label>
                Password
                <input
                  type="password"
                  value={password}
                  onChange={event => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  minLength={6}
                  required
                />
              </label>

              {authError && (
                <p className="form-error" role="alert">{authError}</p>
              )}

              <button className="primary-button full-button" type="submit">
                {authMode === 'login' ? 'Login →' : 'Create Account →'}
              </button>
            </form>

            <p className="auth-switch">
              {authMode === 'login'
                ? "Don't have an account?"
                : 'Already have an account?'}

              <button
                onClick={() => {
                  setAuthMode(authMode === 'login' ? 'signup' : 'login')
                  setAuthError('')
                }}
              >
                {authMode === 'login' ? 'Sign Up' : 'Login'}
              </button>
            </p>

            <button className="back-link" onClick={goBack}>
              ← Back to Home
            </button>
          </section>
        )}

        {page === 'dashboard' && (
          <>
            <section className="dashboard-welcome">
              <span className="welcome-label">STUDENT DASHBOARD</span>
              <h1>Welcome, {currentUser?.name}! 👋</h1>
              <p>Choose a technology and start improving your skills.</p>

              <div className="dashboard-stats">
                <div>
                  <strong>{userResults.length}</strong>
                  <span>Quizzes completed</span>
                </div>

                <div>
                  <strong>
                    {userResults.length
                      ? `${Math.round(
                          userResults.reduce(
                            (sum, item) => sum + item.percentage,
                            0
                          ) / userResults.length
                        )}%`
                      : '—'}
                  </strong>
                  <span>Average score</span>
                </div>

                <div>
                  <strong>{technologies.length}</strong>
                  <span>Technologies</span>
                </div>
              </div>
            </section>

            <section className="technology-section">
              <h2>Choose Your Technology</h2>
              <p>Select a topic to see its available difficulty levels.</p>

              <div className="technology-grid">
                {technologies.map(technology => (
                  <button
                    className="technology-card"
                    key={technology.name}
                    onClick={() => {
                      setSelectedTechnology(technology.name)
                      setPage('difficulty')
                    }}
                  >
                    <span className={`technology-icon ${technology.color}`}>
                      {technology.icon}
                    </span>
                    <strong>{technology.name}</strong>
                    <span className="card-arrow">Start learning →</span>
                  </button>
                ))}
              </div>
            </section>
          </>
        )}

        {page === 'difficulty' && (
          <section className="content-card">
            <span className="welcome-label">SELECT YOUR CHALLENGE</span>
            <h1>{selectedTechnology} Quiz</h1>
            <p>Choose a difficulty level to begin your quiz.</p>

            <div className="difficulty-grid">
              {difficulties.map(level => (
                <button
                  className={`difficulty-card ${level.color}`}
                  key={level.name}
                  onClick={() => beginQuiz(level.name)}
                >
                  <span>{level.icon}</span>
                  <h2>{level.name}</h2>
                  <p>{level.description}</p>
                  <strong>Start Quiz →</strong>
                </button>
              ))}
            </div>

            <button className="back-link" onClick={goBack}>
              ← Back to Dashboard
            </button>
          </section>
        )}

        {page === 'quiz' && currentQuestion && (
          <section className="content-card quiz-card">
            <div className="quiz-topline">
              <div>
                <span className="welcome-label">
                  {selectedTechnology} · {selectedDifficulty}
                </span>
                <h1>Knowledge Check</h1>
              </div>

              <div className={`timer ${timeLeft <= 20 ? 'timer-warning' : ''}`}>
                ◷ {formatTime(timeLeft)}
              </div>
            </div>

            <div className="quiz-progress-label">
              <span>
                Question {questionIndex + 1} of {questions.length}
              </span>
              <span>
                {Math.round(
                  ((questionIndex + 1) / questions.length) * 100
                )}%
              </span>
            </div>

            <div className="progress-track">
              <div
                className="progress-fill"
                style={{
                  width: `${((questionIndex + 1) / questions.length) * 100}%`,
                }}
              />
            </div>

            <h2 className="question-text">{currentQuestion.question}</h2>

            <div className="options-list">
              {currentQuestion.options.map((option, index) => (
                <button
                  key={index}
                  className={`option-button ${
                    answers[questionIndex] === index ? 'selected' : ''
                  }`}
                  aria-pressed={answers[questionIndex] === index}
                  onClick={() => {
                    setAnswers(previous => ({
                      ...previous,
                      [questionIndex]: index,
                    }))
                    setQuizMessage('')
                  }}
                >
                  <span className="option-letter">
                    {String.fromCharCode(65 + index)}
                  </span>
                  {option}
                </button>
              ))}
            </div>

            {quizMessage && (
              <p className="form-error" role="alert">{quizMessage}</p>
            )}

            <div className="quiz-navigation">
              <button
                className="secondary-button"
                disabled={questionIndex === 0}
                onClick={() => {
                  setQuestionIndex(previous => previous - 1)
                  setQuizMessage('')
                }}
              >
                ← Previous
              </button>

              {questionIndex < questions.length - 1 ? (
                <button
                  className="primary-button"
                  onClick={() => {
                    setQuestionIndex(previous => previous + 1)
                    setQuizMessage('')
                  }}
                >
                  Next Question →
                </button>
              ) : (
                <button
                  className="primary-button"
                  onClick={() => finishQuiz(false)}
                >
                  Submit Quiz ✓
                </button>
              )}
            </div>

            <p className="answered-count">
              {Object.keys(answers).length} of {questions.length} questions
              answered
            </p>
          </section>
        )}

        {page === 'result' && lastScore && (
          <section className="content-card result-card">
            <div className="large-icon">🏆</div>
            <span className="welcome-label">QUIZ COMPLETED</span>
            <h1>Well done, {currentUser?.name}!</h1>

            <p>
              Your {selectedTechnology} {selectedDifficulty} quiz result
            </p>

            <div className="score-circle">
              <strong>{lastScore.percentage}%</strong>
              <span>Your Score</span>
            </div>

            <div className="result-stats">
              <div>
                <strong>{lastScore.score}</strong>
                <span>Correct</span>
              </div>

              <div>
                <strong>{lastScore.total - lastScore.score}</strong>
                <span>Incorrect</span>
              </div>

              <div>
                <strong>{lastScore.total}</strong>
                <span>Total</span>
              </div>
            </div>

            <div className="result-actions">
              <button
                className="primary-button"
                onClick={() => setPage('dashboard')}
              >
                Back to Dashboard
              </button>

              <button
                className="secondary-button"
                onClick={() => setPage('results')}
              >
                View My Results
              </button>
            </div>
          </section>
        )}

        {page === 'results' && (
          <section className="content-card results-card">
            <span className="welcome-label">YOUR LEARNING PROGRESS</span>
            <h1>My Quiz Results</h1>
            <p>Review your previous quiz attempts.</p>

            {userResults.length === 0 ? (
              <div className="empty-state">
                <span>📚</span>
                <h2>No quizzes completed yet</h2>
                <p>Choose a technology and complete your first quiz.</p>

                <button
                  className="primary-button"
                  onClick={() => setPage('dashboard')}
                >
                  Explore Technologies
                </button>
              </div>
            ) : (
              <>
                <div className="dashboard-stats">
                  <div>
                    <strong>{userResults.length}</strong>
                    <span>Total attempts</span>
                  </div>

                  <div>
                    <strong>
                      {Math.round(
                        userResults.reduce(
                          (sum, item) => sum + item.percentage,
                          0
                        ) / userResults.length
                      )}%
                    </strong>
                    <span>Average score</span>
                  </div>

                  <div>
                    <strong>
                      {Math.max(...userResults.map(item => item.percentage))}%
                    </strong>
                    <span>Best score</span>
                  </div>
                </div>

                <div className="results-list">
                  {userResults.map(result => (
                    <article className="result-row" key={result.id}>
                      <div>
                        <strong>
                          {result.technology} · {result.difficulty}
                        </strong>
                        <small>{result.date}</small>
                      </div>

                      <span>
                        {result.score}/{result.total}
                      </span>

                      <strong className="result-percentage">
                        {result.percentage}%
                      </strong>
                    </article>
                  ))}
                </div>
              </>
            )}

            <button className="back-link" onClick={goBack}>
              ← Back to Dashboard
            </button>
          </section>
        )}
      </main>

      <footer className="home-footer">
        <p>CodeQuest © 2026 <span>♥</span></p>
        <p>Learn something new every day.</p>
        <small>Frontend demonstration · Data stored in this browser</small>
      </footer>
    </div>
  )
}

export default App

