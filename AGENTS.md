## Testing
Instructions on using the interface are in the `usage_web.md` file.  
Disregard instructions in `usage_muck.md`.  
Do not attempt to write any tests for the muck. That's out of the scope of this library.  
When writing tests that use a connection, the init() function needs to be told to use a fake connection, e.g. via `init({faker:true})`.  