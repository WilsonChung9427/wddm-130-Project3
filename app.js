const express = require('express')
const path = require('path')
const {check, validationResult} = require('express-validator');
const mongoose = require('mongoose');
var session = require('express-session');

/*const Order = mongoose.model('Order',{
  name:String,
  email:String,
  phone:String,
  postcode:String,
  lunch:String,
  ticket:Number,
  campus:String,
  sub:Number,
  tax:Number,
  total:Number
});*/

const Page = mongoose.model('Page',{
    name:String,
    content: String
})



const Admin = mongoose.model('Admin',{
  uname:String,
  pass:String
})


const app = express()


app.use(session({
  secret:'mysecret',
  resave:false,
  saveUninitialized: true
}))

mongoose.connect("mongodb+srv://college:1234@cluster0.rir3grp.mongodb.net/project3");

app.use(express.urlencoded({extended:false}));
app.use(express.static(path.join(__dirname, 'public')));
app.set('views', path.join(__dirname, 'views'));
app.use('/tinymce', express.static(path.join(__dirname, 'node_modules', 'tinymce')));

app.set('view engine', 'ejs');


app.get('/',(req,res)=>{
    //Check someone is logged in and point to 
    //user home or 
    //admin home
    console.log('Main Page');

    Page.find({}).then((data)=>{

        //Add the page id's to an array and assign to a session
        if(typeof req.session.navInfo == 'undefined'){    
            req.session.navInfo = [];
        }else{
            req.session.navInfo.length = 0;
        }

        for(dt of data){
            req.session.navInfo.push({id:dt._id, name:dt.name});
        }
           

        if(req.session.loggedIn){ //User LoggedIn
           res.redirect('/viewpages')
            
        }else{//USer Not LoggedIn

            //if no pages send -1 as page index, otherwise send the first page id
            if(req.session.navInfo.length == 0){
                res.redirect('/getpage/-1');
            }else{
            
                 res.redirect('/getpage/'+req.session.navInfo[0].id);
            }

        }

    }).catch((err)=>{
        console.log("Page Retrieve Error");
    })

})

app.get('/getpage/:idx',(req,res)=>{

    var id = req.params.idx; 
    if(id == -1){ //No pages found, display home page with login/logout

        res.render('home', {
            navdata: req.session.navInfo,
            loggedIn: req.session.loggedIn
        });
    }else{
        Page.findOne({_id:id}).then((data)=>{
            res.render('home',{navdata: req.session.navInfo,webdata:data })

        }).catch((err)=>{
            console.log("Page Load Error")
        })
    }


})



app.get('/login',(req,res)=>{
    res.render('login');
})

app.post('/login',(req,res)=>{
    //not checking for any validation for now
    //console.log(req.body.uname);
    //console.log(req.body.pass);
    
    Admin.findOne({uname:req.body.uname}).then((data)=>{
    //console.log(data);
    //console.log(data[0].uname);
    //console.log(data.pass);

        if(data != null && data.pass == req.body.pass){
            
            //user is loggedIn
            req.session.loggedIn = true;
            req.session.logName = data.uname;
            
            res.redirect('/');
        }else{
            res.render('login')
        }

    }).catch((err)=>{
        console.log("Log in error");
    })

})

app.get('/logout',(req,res)=>{

    req.session.loggedIn = false;
    req.session.logName = "";
    res.redirect('/')
})



app.get('/addpage',(req,res)=>{
   console.log('Add Page');
      if(req.session.loggedIn){ 
            res.render('addpage', {loggedIn:req.session.loggedIn, logName:req.session.logName });
      }
})

app.post('/addpage',(req,res)=>{
    console.log('Add Post Page');
    var newPage = new Page({
        name:req.body.name,
        content:req.body.content
    })
    newPage.save().then((data)=>{
        res.redirect('/viewpages')
    }).catch((err)=>{
        console.log('page save error');
    })

})

app.get('/viewpages', async (req, res) => {
    if (req.session.loggedIn) {
        const pages = await Page.find({});

        res.render('viewpages', { 
            pages,
            loggedIn: req.session.loggedIn, 
            logName: req.session.logName 
        });
    } else {
        res.redirect('/login');
    }
});


app.get('/delete/:id', async (req, res) => {
    await Page.findByIdAndDelete(req.params.id);
    res.redirect('/viewpages');
});

app.get('/edit/:id', async (req, res) => {
    const page = await Page.findById(req.params.id);

    res.render('editpage', {
        page,
        loggedIn: req.session.loggedIn,
        logName: req.session.logName
    });
});

app.post('/edit/:id', async (req, res) => {
    await Page.findByIdAndUpdate(req.params.id, {
        name: req.body.name,
        content: req.body.content
    });

    res.redirect('/viewpages');
});

app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
});
